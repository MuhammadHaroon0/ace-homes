import crypto from "crypto";

export function generateInviteToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

interface InviteEmailTemplateParams {
  recipientEmail: string;
  inviterName: string;
  inviteToken: string;
  role: string;
}

export function generateInviteEmailHTML({
  recipientEmail,
  inviterName,
  inviteToken,
  role,
}: InviteEmailTemplateParams): string {
  const inviteUrl = `${process.env.NEXTAUTH_URL}/signup?token=${inviteToken}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background-color: #f9f9f9; padding: 30px; margin-top: 0; border-radius: 0 0 8px 8px; }
    .button { display: inline-block; background-color: #4F46E5; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
    .details { margin: 20px 0; padding: 15px; background-color: #fff; border-radius: 6px; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📧 You're Invited!</h1>
    </div>
    <div class="content">
      <p>Hi there,</p>
      <p><strong>${inviterName}</strong> has invited you to join ACE Homes as a <strong>${role}</strong>.</p>

      <div class="details">
        <strong>Your Details:</strong><br/>
        Email: ${recipientEmail}<br/>
        Role: ${role}
      </div>

      <p>Click the button below to accept your invitation and create your account:</p>

      <center>
        <a href="${inviteUrl}" class="button" style="color: #ffffff;">Accept Invitation</a>
      </center>
      <p style="font-size: 12px; color: #666; margin-top: 20px;">
        Or copy and paste this link into your browser:<br/>
        <a href="${inviteUrl}">${inviteUrl}</a>
      </p>
      <p style="margin-top: 30px; color: #666;">
        <strong>Note:</strong> This invitation link will expire in 7 days.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated invitation from ACE Homes.</p>
    </div>
  </div>
</body>
</html>
  `;
}

export function generateInviteEmailText({
  recipientEmail,
  inviterName,
  inviteToken,
  role,
}: InviteEmailTemplateParams): string {
  const inviteUrl = `${process.env.NEXTAUTH_URL}/signup?token=${inviteToken}`;

  return `
You're Invited to Join ACE Homes

${inviterName} has invited you to join as a ${role}.

Your Email: ${recipientEmail}
Your Role: ${role}

Accept your invitation by visiting:
${inviteUrl}

Note: This invitation link will expire in 7 days.

---
This is an automated invitation from ACE Homes.
  `.trim();
}
