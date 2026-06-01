import 'server-only';

import { marked } from 'marked';

/**
 * Renders the weekly digest email. Takes the markdown produced by
 * `formatWeeklyDigest` and returns styled HTML plus a plaintext fallback
 * (the markdown itself, which reads fine unrendered).
 *
 * Styling uses an embedded <style> block scoped under `.digest` plus an
 * inline-styled outer shell, matching `magicLink.ts`. Gmail and Apple Mail
 * support embedded <style>; the inline shell carries the brand framing for
 * clients that strip it.
 *
 * Note on safety: the digest is built from the recipient's *own* data and is
 * sent only to that same recipient, so any HTML a user could embed in a note
 * lands only in their own inbox, where mail clients neutralize active content.
 * We therefore render markdown as-is rather than pulling in a sanitizer.
 */
export function renderWeeklyDigestEmail(markdownContent: string): {
  html: string;
  text: string;
} {
  const body = marked.parse(markdownContent, { gfm: true, async: false }) as string;
  const preheader = 'Your weekly spend, runway, budget alerts, and upcoming bills.';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light only" />
    <title>Your Burnrate weekly digest</title>
    <style>
      .digest { font-size:15px; line-height:1.6; color:#3c4049; }
      .digest h1 { margin:0 0 4px 0; font-size:22px; line-height:1.25; font-weight:700; color:#1a1d24; letter-spacing:-0.01em; }
      .digest h2 { margin:28px 0 10px 0; font-size:15px; font-weight:700; color:#1a1d24; text-transform:uppercase; letter-spacing:0.06em; border-bottom:1px solid #ece4d3; padding-bottom:6px; }
      .digest p { margin:0 0 12px 0; }
      .digest strong { color:#1a1d24; }
      .digest ul { margin:0 0 12px 0; padding-left:20px; }
      .digest li { margin:0 0 6px 0; }
      .digest blockquote { margin:0 0 16px 0; padding:10px 16px; background-color:#f4efe4; border-left:3px solid #10b981; border-radius:6px; color:#3c4049; font-size:14px; }
      .digest blockquote p { margin:0; }
      .digest table { width:100%; border-collapse:collapse; margin:0 0 16px 0; font-size:14px; }
      .digest th { text-align:left; padding:8px 10px; background-color:#f4efe4; color:#6b6f78; font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:0.04em; border-bottom:1px solid #e5dccb; }
      .digest td { padding:8px 10px; border-bottom:1px solid #ece4d3; color:#1a1d24; }
      .digest th[align="right"], .digest td[align="right"] { text-align:right; }
      .digest pre { margin:0 0 16px 0; padding:14px 16px; background-color:#1a1d24; color:#e8eef0; border-radius:10px; overflow-x:auto; font-size:12.5px; line-height:1.5; font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace; }
      .digest code { font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace; }
      .digest pre code { color:#e8eef0; white-space:pre; }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f4efe4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#1a1d24;">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f4efe4;">${escapeHtml(preheader)}</div>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4efe4;">
      <tr>
        <td align="center" style="padding:40px 16px;">

          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;background-color:#fffdf7;border:1px solid #e5dccb;border-radius:14px;">
            <tr>
              <td style="padding:32px 40px 4px 40px;">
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
              <td style="padding:16px 40px 36px 40px;">
                <div class="digest">${body}</div>
              </td>
            </tr>

            <tr>
              <td style="padding:0 40px 28px 40px;border-top:1px solid #ece4d3;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding-top:18px;font-size:11px;line-height:1.5;color:#8a8f99;">
                      You receive this weekly because the digest is enabled on your account. Turn it off any time under Account &rarr; Notifications on burnrate.baniamin.com.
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

  return { html, text: markdownContent };
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
