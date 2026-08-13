# TableList Manual Testing Guide

Open `http://localhost:4173`.

## 1. Sign In And Switch Accounts

1. Click `Sign out` if you are already inside the app.
2. Click `Test as member`.
3. Confirm you land on `Today` and the navigation shows `Today`, `Discover`, `Tables`, `You`, and `Trust`.
4. Use the account dropdown to switch to `marcus@capital.local`.
5. Click `Switch` and confirm the profile/account changes.

## 2. Join As A New Member

1. Click `Sign out`.
2. Fill out the `Apply` form with a fresh email and a LinkedIn URL.
3. Click `Submit application`.
4. Confirm you enter the app immediately and can open `Discover`, `Tables`, and `Trust`.

## 3. Host A Table

1. Sign in as `ava@northstar.local`.
2. Open `Tables`.
3. In `Host a table`, choose at least one other member.
4. Optionally change title, date, format, budget, topics, location, and notes.
5. Click `Host this table`.
6. Confirm the new table appears with host controls and that Ava is included as host.

## 4. RSVP As A Guest

1. Switch to a member invited to the table.
2. Open `Tables`.
3. Find the table you created and click `Accept`.
4. Confirm the RSVP changes to `accepted` and deposit changes to `authorized`.
5. Confirm the table changes to `confirmed` once the host and at least one guest are accepted.

## 5. Use Discovery

1. Open `Discover`.
2. Click `Save` on a person.
3. Confirm the saved count increases.
4. Click `Like` on another person.
5. Click `Ask intro` and confirm the toast says the intro request was saved.

## 6. Use The Calendar And Table Details

1. Open `Tables`.
2. Confirm upcoming tables appear in the calendar strip with date, time, format, and status.
3. Open a table card and confirm it clearly shows host, guest list, RSVP, deposit, chat, and prep prompts.

## 7. Complete A Table And Leave Feedback

1. Switch back to the table host.
2. Open `Tables`.
3. Click `Complete`.
4. Mark attendance for guests with `Attended` or `No-show`.
5. Fill out the feedback form and click `Save feedback`.

## 8. Test Trust Tools

1. Open `Trust`.
2. File a report about another member.
3. Confirm the report appears in your trust history.
4. Block another member and confirm the block appears.

## Automated Smoke Test

Run this while the server is running:

```powershell
node scripts/smoke-test.js
```

The smoke test signs in as a member, creates a new member, hosts a table, RSVPs, completes it, leaves feedback, files a report, and then removes its temporary data.

## Reset Notes

The app persists state to `data/db.json`. To reset to seed data, stop the server, delete `data/db.json`, then run:

```powershell
node server.js
```
