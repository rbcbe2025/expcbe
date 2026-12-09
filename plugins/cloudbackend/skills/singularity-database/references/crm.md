# The CRM — e-mail to your users

The built-in CRM sends the e-mails a deployed application's users get: verification and welcome mails, reminders, account deletion. Connecting a mail host, writing the mails, their design, the rules that send them, and publishing.

1 topics from the published CloudBackend documentation, generated on 2026-12-09. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [Send mail with CRM](#send-mail-with-crm)

## Send mail with CRM

Setting up mail goes in five steps: connect a mail server, write the mails, give them your look, decide when each one is sent, and publish. Take your time; nothing reaches your users until that last step.

### 1. Connect a mail server

Your mails go out through an SMTP server of your choice, for example your company's. Open the `Sending` tab and click `Set up mail host`. Fill in the server's host and an encrypted port such as 587, the username and the password or API key, and the two addresses your mails come from and get replies to. Then click `Add`. All four server fields are needed; without one, the server isn't saved.

The two addresses become the default sender for every mail that doesn't name its own. You can change them later in the `Sender` card just below.


### 2. Write the mails

You don't start from nothing. The first time you open CRM it creates the standard mails, each with its rule: a new password, deleting a user, a two-factor login code, a welcome mail with a verification link, and a mail with a new verification link. Both links open your tenant's sign-in, which verifies the address (see `Verifying the e-mail address`); the welcome mail starts switched off. If any of them go missing, `Add missing standard mails` on the Sending tab brings them back without touching the ones you have edited.

The `Mail` tab lists your mails. Click one to open it in the editor, or `Create` a new one. In the editor you set the subject, who it comes from and the e-mail group, and write the content right on the page: type your headings and paragraphs, and add a heading, an info box, a button or a link where you need one.

To make a mail personal, add variables such as `{$username}` from `{$} Variable`, or just type `{$`. They work in the subject too, and the `?` button lists them all. If you prefer markup, the `Code` tab shows the mail as XML.

Save with the floppy disk button. The preview beside the editor shows the mail as your users will see it, and `Test` sends the published version to you.


### 3. Give them your look

On the `Design` tab you brand all your mails at once: your logo (and one for dark backgrounds), the heading font, the colours of the header and buttons, and a footer with your copyright, links to your social channels and, if you like, an information box at the end of every mail. Use a PNG or JPG on a public https address for the logo; Gmail and Outlook don't show SVG. Click `Save` when you're done.

Mails are grouped, and each group is sent with a layout. A group without a layout of its own uses the default. To make your own, pick a layout and click `New` to start from a copy, or upload one; you can preview it and edit its code right there.

A project's mails follow the project's own design, which you set on the project's page.

### 4. Decide when each mail is sent

A rule connects a mail to an event, such as a new user signing up or someone changing their password. On the `Rules` tab, select a rule to edit it, or `Create` a new one, which starts switched off.

Choose the event under `When` and the mail under `Send`. If the mail needs a code or a link, such as a verification link, `Action` makes it; the right action is filled in when you pick an event that needs one, and a warning tells you if the mail doesn't use it yet. To send the mail only to some users, add filters, for example how long ago they signed up or last logged in, whether they have a premium account, or whether they use the app on mobile or desktop.

Click `Save`, and switch the rule on in the `Active` column. The standard rules already have their event and action, so for those you only change the mail. `Send me a test` sends you the published mail, so publish first if you want to test your latest changes.


### 5. Publish

When everything is ready, click `Publish`. Before anything goes out, it shows you which rules will go live, each with its mail, and asks you to confirm. Publish takes each mail as it was last saved, so save your mails first.

Publishing always includes the tenant and every project together, whichever one `Scope` shows. A project's own rules can answer two events: a member joining the project, and someone signing up to its app.

#### Next

- [Clients](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/clients)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm/send-mail>*

---
