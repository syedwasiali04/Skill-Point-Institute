# Skill Point Institute

Public website and admin dashboard for Skill Point Institute, Korangi, Karachi.

## Live site

The site is published with GitHub Pages. Its public files are served from this repository, and application submissions, admin sign-in, dashboard content, and media use Supabase.

- Admin: [open the dashboard](https://syedwasiali04.github.io/Skill-Point-Institute/admin.html)
- Backend: Supabase project `dwrbvvqfgywufmxztzuh`, Mumbai region.

## Admin access

The initial admin allowlist contains `syedwasiali04@gmail.com`. Sign in with the email and password created in Supabase Auth. In the dashboard, **Manage admin access** lets admins allow another email; that person must be invited or sign up with the same email before access works.

## Deployment

GitHub Actions deploys the repository root to GitHub Pages on each push to `main`. The frontend uses the Supabase publishable key in `site-config.js`; it is intended to be public. Never put Supabase secret or service-role keys in this repository.
