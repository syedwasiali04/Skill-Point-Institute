# Skill Point Institute

A responsive institute website with a local dashboard for managing content and admissions.

## Open the dashboard

From the project folder in PowerShell, run

```powershell
.\SkillPoint.exe --admin --port 8081
```

Open [the dashboard](http://localhost:8081/admin) or [the website](http://localhost:8081/). The website footer also links to the dashboard in admin mode. Keep the terminal open while using the site. Press Ctrl+C to stop it.

For the website without the dashboard, run `.\SkillPoint.exe --port 8081`.

## Manage the website

- **Courses & shifts** lets you add, edit, hide, and remove courses. Select a main instructor and add substitutes in priority order. Use the up and down buttons to reorder substitutes. Each shift uses the main instructor when available, then the first available substitute. An instructor already teaching an overlapping shift is skipped. Open **Shifts** to choose the seven hourly shifts from 3:00 PM to 10:00 PM, or select **All shifts**. Mark courses as featured in the course editor.
- **Faculty** lets you maintain instructor profiles, record availability windows with a Monday–Sunday checklist, and add or remove course assignments. Monday–Saturday are preselected when days are unspecified. Sunday is optional.
- **Admissions** lets you review applications, assign a class, and manually approve, reject, or return an application to pending. Approved applications contribute to enrollment totals.
- **Homepage slides** lets you upload, select, and remove homepage images and set the slideshow speed. JPG, PNG, and WebP uploads can be up to 5 MB.
- **Website settings** controls the institute name, logos, homepage text and sections, contact and social links, map link, color palette, opening hours, weekly schedule, and whether admissions are open. Branding and other optional settings are collapsed.
- To change the location, open **Website settings → Location & Google Maps**. Edit the location name and address, then paste a link copied from Google Maps using **Share**. Use **Open pin** to check the link before saving.

The institute operates six days a week. The specific operating days remain unconfirmed. The seven shifts run hourly from 3:00 PM to 10:00 PM. The public schedule groups classes by shift and sorts courses alphabetically within each shift.

The website displays shift ranges in course details, schedules, and admission forms. The homepage slideshow advances every six seconds by default. Change the speed under **Homepage slides**. It respects reduced-motion preferences.

After an admission is saved, a new page displays a prepared WhatsApp message with the student's name, course, shift, and application reference. Email and phone numbers are excluded from the message. The student opens WhatsApp and taps **Send** to deliver it.

Save each editor to publish its changes locally. Refresh an already-open public page to see the latest content.

## Local data

The initial content lives in `catalog.js`. Dashboard saves create `data/site.json`, which takes precedence over the initial content. Applications are stored in `data/applications.json` and uploaded photos in `assets/uploads`. Back up these files and folders to retain your changes. Removing a course keeps its application history.

Enrollment totals combine the previous enrollment entered for a shift with applications approved in the dashboard. Leave the previous count blank if it is unknown.

The dashboard requires an administrator email and password. Before the first `--admin` launch, set `SP_ADMIN_EMAIL` and `SP_ADMIN_PASSWORD` in the environment. Use a password with at least 10 characters. The first launch stores a salted password hash in `data/admin-users.json`; keep this file private and backed up. Signed-in administrators can use **Manage admin access** to add an email and temporary password or remove an account. Ask each new admin to change their temporary password before sharing the site.

The local server applies a limit of 120 requests per minute per client IP. It still binds to localhost. Remote staff access requires hosting behind HTTPS; do not expose the local server directly to the internet.

## Build

After changing `SkillPoint.cs`, stop the running server and run `.\build.cmd`. The build uses the Windows .NET Framework C# compiler.

The command-line review options remain available

```powershell
.\SkillPoint.exe --list
.\SkillPoint.exe --approve SP-REFERENCE
.\SkillPoint.exe --reject SP-REFERENCE
```

Replace `SP-REFERENCE` with the application reference shown by the list command.

## Assets

The original logo and yellow-gold versions are in `assets/`. The included photographs are illustrative stock images. Replace them with institute photos through the dashboard. Photo credits are recorded in `assets/credits.md`. Manrope is distributed under the SIL Open Font License.

Opening `index.html` directly provides a static preview. Admissions in that preview stay on the device and do not reach the local server.

