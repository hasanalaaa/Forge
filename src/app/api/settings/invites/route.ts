/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { WorkspaceRole, InviteStatus } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameter: workspaceId' },
        { status: 400 }
      );
    }

    // Verify user is member
    const membership = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: session.user.id },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Fetch current workspace members
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            image: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    // 2. Fetch pending invites
    const invites = await prisma.workspaceInvite.findMany({
      where: {
        workspaceId,
        status: InviteStatus.PENDING,
        expiresAt: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ members, invites });
  } catch (error: any) {
    console.error('Error fetching workspace team:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { email, role, workspaceId } = await req.json();

    if (!email || !role || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: email, role, workspaceId' },
        { status: 400 }
      );
    }

    // Verify user is owner/editor to invite members
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
        role: { in: [WorkspaceRole.OWNER, WorkspaceRole.EDITOR] },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if user is already a member
    const existingMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        user: { email },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        { error: 'User is already a member of this workspace.' },
        { status: 400 }
      );
    }

    // Delete any previous pending invites to this email
    await prisma.workspaceInvite.deleteMany({
      where: {
        workspaceId,
        email,
        status: InviteStatus.PENDING,
      },
    });

    // Create the new invite
    const invite = await prisma.workspaceInvite.create({
      data: {
        workspaceId,
        email,
        role: role as WorkspaceRole,
        invitedBy: session.user.name || session.user.email || 'Workspace Admin',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), // 7 days
      },
    });

    // Send transactional invite email (Resend API direct fetch + fallback mock)
    const resendKey = process.env.RESEND_API_KEY;
    const origin = req.headers.get('origin') || 'http://localhost:3000';
    const verifyUrl = `${origin}/verify?inviteId=${invite.id}`;

    if (resendKey && resendKey !== 'mock-resend-key') {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Forge Platform <onboarding@resend.dev>',
            to: email,
            subject: 'Invitation to join Forge Workspace',
            html: `
              <div style="font-family: sans-serif; padding: 24px; color: #111;">
                <h2>You have been invited!</h2>
                <p>${invite.invitedBy} has invited you to join their collaborative workspace on Forge.</p>
                <p>Click the link below to accept the invitation and configure your account:</p>
                <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background: #7C3AED; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 12px;">Accept Invitation</a>
                <p style="font-size: 11px; color: #666; margin-top: 24px;">This invitation will expire in 7 days.</p>
              </div>
            `,
          }),
        });
        console.log(`[Invites] Resend email dispatched to ${email}`);
      } catch (err) {
        console.error('[Invites] Failed to send email via Resend:', err);
      }
    } else {
      console.log(`\n========================================================\n[MOCK EMAIL DISPATCH]\nTo: ${email}\nSubject: Invitation to join Forge Workspace\nLink: ${verifyUrl}\n========================================================\n`);
    }

    return NextResponse.json(invite, { status: 201 });
  } catch (error: any) {
    console.error('Error creating workspace invite:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const inviteId = searchParams.get('inviteId');
    const workspaceId = searchParams.get('workspaceId');

    if (!inviteId || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: inviteId, workspaceId' },
        { status: 400 }
      );
    }

    // Verify user is owner/editor to revoke invites
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
        role: { in: [WorkspaceRole.OWNER, WorkspaceRole.EDITOR] },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.workspaceInvite.update({
      where: { id: inviteId },
      data: { status: InviteStatus.REVOKED },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error revoking workspace invite:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
