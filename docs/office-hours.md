Status: Current

# Office hours applications

Monthly group office hours (60 to 90 minutes) for junior and new-grad tech folks.
Allowed by the 2026-12-21 amendment to Law 5.

## The flow

1. A visitor fills in `/office-hours` (name, email, domain/area, what they hope to get
   out of it). Validation is shared by the form and the server (`lib/office-hours.ts`).
   A hidden honeypot field drops naive bots.
2. `POST /api/office-hours` (`app/api/office-hours/route.ts`):
   - opens an issue labelled `pending` in the private repo
     [polecatspeaks/office-hours-applications](https://github.com/polecatspeaks/office-hours-applications),
   - emails a copy to `chris@lawfulshenanigans.com` through Resend, reply-to the
     applicant, with the issue link.
   If one of the two fails, the other is enough and the visitor sees success. If both
   fail, the visitor is asked to try again later. Nothing is stored on the site.
3. Chris reviews the open `pending` issues and adds `accepted` or `declined`. A GitHub
   Action in the review repo emails the applicant the matching template, comments,
   labels the issue `notified` and closes it. Details are in that repo's README.

## Setup (one time)

**Resend.** Create an account, add and verify a sending domain (DNS records in the
domain's DNS), and create an API key with send access.

**GitHub token for the site.** A fine-grained personal access token, resource owner
`polecatspeaks`, repository access *only* `office-hours-applications`, permission
*Issues: Read and write*. Nothing else.

**Vercel** (Project Settings -> Environment Variables, Production and Preview). None
of these may use the `NEXT_PUBLIC_` prefix.

| Name | Value |
|---|---|
| `RESEND_API_KEY` | the Resend API key |
| `OFFICE_HOURS_FROM` | a sender on the verified domain, e.g. `Office Hours <office-hours@star-stack.io>` |
| `OFFICE_HOURS_GITHUB_TOKEN` | the fine-grained token above |
| `OFFICE_HOURS_REPO` | `polecatspeaks/office-hours-applications` |

Until all four are set, the form answers "Applications are not open right now."
(HTTP 503). The build does not depend on them, so a missing key never breaks the site
(Law 4).

**Review repo** (Settings -> Secrets and variables -> Actions): secret
`RESEND_API_KEY`, variables `OFFICE_HOURS_FROM` and
`OFFICE_HOURS_REPLY_TO` (`chris@lawfulshenanigans.com`).

## Known limits

- No rate limiting beyond the honeypot. If spam shows up, add Vercel's firewall rate
  limit on `/api/office-hours` before adding anything that tracks visitors (Law 5).
- The accept and decline email wording lives in the review repo's `templates/`. A
  template containing `TODO` is never sent.
