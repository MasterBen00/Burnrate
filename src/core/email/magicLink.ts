import 'server-only';

/**
 * Renders the magic-link sign-in email. Returns both HTML and a minimal
 * plaintext fallback. The HTML body intentionally hides the raw URL behind
 * a button; the plaintext fallback still carries the URL because some
 * accessibility tools and HTML-stripped mail clients have no other way in.
 */
export function renderMagicLinkEmail(url: string): { html: string; text: string } {
  const subject = 'Sign in to Burnrate';
  const preheader = 'Your sign-in link is ready. It expires in 10 minutes.';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light only" />
    <title>${escape(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4efe4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#1a1d24;">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f4efe4;">${escape(preheader)}</div>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4efe4;">
      <tr>
        <td align="center" style="padding:48px 16px;">

          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:520px;background-color:#fffdf7;border:1px solid #e5dccb;border-radius:14px;">
            <tr>
              <td style="padding:36px 40px 8px 40px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding-right:10px;vertical-align:middle;">
                      <div style="width:10px;height:10px;border-radius:9999px;background-color:#10b981;"></div>
                    </td>
                    <td style="font-size:11px;font-weight:700;letter-spacing:3px;color:#6b6f78;text-transform:uppercase;vertical-align:middle;">
                      Burnrate
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 40px 8px 40px;">
                <h1 style="margin:0;font-size:26px;line-height:1.25;font-weight:700;color:#1a1d24;letter-spacing:-0.01em;">
                  Sign in to Burnrate
                </h1>
              </td>
            </tr>

            <tr>
              <td style="padding:14px 40px 28px 40px;font-size:15px;line-height:1.6;color:#3c4049;">
                Tap the button below to finish signing in. This link will sign you in to your account on burnrate.baniamin.com and expires in <strong style="color:#1a1d24;">10 minutes</strong>.
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:0 40px 12px 40px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" bgcolor="#1a1d24" style="border-radius:9999px;">
                      <a href="${escapeAttr(url)}"
                         target="_blank"
                         rel="noopener"
                         style="display:inline-block;padding:15px 38px;font-size:15px;font-weight:600;color:#fffdf7;text-decoration:none;border-radius:9999px;background-color:#1a1d24;">
                        Sign in
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:18px 40px 36px 40px;font-size:13px;line-height:1.55;color:#6b6f78;">
                If you didn&rsquo;t request this email, you can safely ignore it &mdash; no one can sign in without opening the link from your inbox.
              </td>
            </tr>

            <tr>
              <td style="padding:0 40px 28px 40px;border-top:1px solid #ece4d3;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding-top:18px;font-size:11px;line-height:1.5;color:#8a8f99;">
                      Sent because someone &mdash; hopefully you &mdash; entered this email on burnrate.baniamin.com.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <div style="padding-top:18px;font-size:11px;color:#8a8f99;letter-spacing:1px;text-transform:uppercase;">
            burnrate.baniamin.com
          </div>

        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    'Sign in to Burnrate',
    '',
    'Tap the button in this email to finish signing in. The link expires in 10 minutes.',
    '',
    "If your email client doesn't render the button, open this URL in your browser:",
    url,
    '',
    "If you didn't request this email, you can safely ignore it.",
  ].join('\n');

  return { html, text };
}

function escape(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(input: string): string {
  return escape(input);
}
