# Users, roles and groups — step by step

Creating identities and roles, setting role ACLs, assigning roles, and managing groups (create, configure, invite, group ACLs, delete) in the CloudBackend PaaS console, with the CLI command and the XIOS/3 process markup for each.

11 topics from the published CloudBackend documentation, generated on 2026-12-08. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [Create Identity](#create-identity)
- [Create Role](#create-role)
- [Manage Groups](#manage-groups)
- [Configure Group](#configure-group)
- [Create Group](#create-group)
- [Delete Group](#delete-group)
- [Group ACLs](#group-acls)
- [Manage Roles](#manage-roles)
- [Remove Identity](#remove-identity)
- [Remove Role](#remove-role)
- [Role ACLs](#role-acls)

## Create Identity

### Creating a new identity

To create a new identity, click `Create...` in the toolbar at the top right of the Identities section. Identities are one of the most important concepts in CloudBackend, as all data created in the database is tied to the identity that created it, be it an end user, an IoT sensor, or a backend API logged in as an identity. So think of an `Identity` not only as a user, but as anything that needs authenticated access to the database.

> **Tip:** Create identities for each developer, data scientist, support person, billing responsible, and internal staff that should have access to the database. Remember to give them the correct roles and ACLs. Identity accounts created by a deployed and published application have no role by default; they are the end users of a SaaS application built on top of CloudBackend. Identities without a role are not allowed to log in to the database.

The `Create Identity` window asks for `First name`, `Last name`, `E-mail`, `Username`, `Password` and `Repeat Password`. The password must be at least 16 characters long. Click `Create` to create the identity, or `Cancel` to close the window without creating it.


As the window says, external users of a SaaS application should not be created here: give the application a login page with a Create Account option, so users can sign themselves up. If you need to import a large set of users from an existing organization (LDAP, ActiveDirectory etc) by program, use the SDK Mobile, IoT and Cloud for that purpose.

### Verifying the e-mail address

Creating an identity sends the tenant's `signup` mail, when the tenant's CRM has a mail host and an active rule for it. The CRM's standard `Welcome and verify email` (must-email, switched off at first) and `Verify email`, sent when a new link is asked for, have a verification link to `https://[tenant].db.cloudbackend.com/?verify=[code]`. Opening it shows the CloudBackend PaaS sign-in card, which says the e-mail address is verified, that the link has already been used or is not valid, or that something went wrong and offers `Try Again`; `Log In` goes on to the sign-in form. Opened while already signed in, the link is verified in a message and the session goes on; with `Verified email to sign in` on, an identity that wasn't verified yet is asked to sign in again.

To let only verified identities in, open `Tenant Settings...` and switch on `Verified email to sign in` on the `Config` tab. Switching it on asks first. The setting applies at once. An identity whose e-mail address isn't verified is then signed out right after signing in, and asked for a new link, which the CRM's standard `sendVerificationCode` rule mails; the message says so when the backend took the request, and otherwise asks them to get a new link from an administrator. The tenant's `Owner` can always sign in, so the tenant can't lock itself out. The link is sent by the CRM's verification mail: without a mail host and that mail, users receive nothing.

> **Note:** The owner of the tenant (an organization or individual) is legally responsible for all the tenant identities created. We recommend that each identity created externally has agreed to an End-user License Agreement (EULA) similar to the EULA accepted by logging in to the CloudBackend database.

### CLI Commands

To list do:

**CLI Syntax**

```console
members 
```

For more information see:

- [Group Members](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-members)

### Process Development Information

Example creating an identity sub account in the tenant group.

**Process Syntax**

```xml
<operation name="tenant">
  <createUser username="{#CreateIdentity#uInput}" password="{#CreateIdentity#userpassInput}" firstname="{#CreateIdentity#fnInput}" lastname="{#CreateIdentity#lnInput}" email="{#CreateIdentity#eInput}" source="{$tenantName}" token="{$captchaToken}" responseAlias="createAccountResponse"/>
</operation> 
```

#### Next

- [Create Role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-role)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-identity>*

---

## Create Role

### Creating a new role

When you have created a new `identity`, the next step is to create a new `role`. Click `Roles...` in the toolbar at the top right to open the `Manage Roles` window. It shows the roles of what is selected in the `Projects` tree: the tenant or a project. `Roles...` in `Project Settings...` opens the same window. Note that an identity without a role cannot log in to the database (it is considered an end user of a SaaS application with no business logging in to the database).

The `Manage Roles` window shows the roles as tiles on the left. There are always the default `Owner` and `Administrator` roles, which cannot be renamed or deleted. You cannot change what the default roles may do either, since they are made by the system and have a special meaning.


Click `Create...` at the bottom right of the window to create a new role. It asks for the name of the new role. Click `OK` to close the window.

> **Tip:** Use descriptive role names like `Developer`, `Tester` etc. that describe what the role is for.

> **Tip:** End users are normally not given roles like these; they use a dedicated deployed application.

### CLI Commands

To list do:

**CLI Syntax**

```console
roles tenant 
```

For more information see:

- [Group Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-roles)

### Process Development Information

Example creating a role.

**Process Syntax**

```xml
<operation name="groups" value="{{{#RoleView#groupTree#@xlink:href}/.index}#index/key[@name='path']/text()}">
  <create type="role" name="{$roleName}" />
</operation> 
```

For more information see:

- create

#### Next

- [Role ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/role-acls)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-role>*

---

## Manage Groups

All groups in the tenant are sub-groups of the tenant group, and the app calls them `projects`. They are listed in the `Projects` tree on the left of the `Identities` section, under `Tenant`. Select a project to see its members and bans on the right, and to use the buttons under the tree.

Select a member in the `Members` tab to open its `Details` panel. Its `Membership` card has `Kick Member`, which needs delete on the project's `Identities` ACL, and `Ban Member`. Both are greyed out for the project's Owner and for yourself. Banned members are listed in the `Bans` tab; select one there and click `Unban` to lift the ban. An unbanned identity is not a member again. Ban, Unban and the `Bans` tab follow the project's `Bans` ACL.

This subsection covers how to do the following in CloudBackend PaaS:

- Creating a project
- Deleting projects
- Configuring a project
- Setting a project's ACLs

#### Next

- [Create Group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/create)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups>*

---

## Configure Group

Select a project and click `Explore...` to open the project's `database` in the [Database](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer) section. Each project has its own database, which partitions the data between projects.

Select a project and click `Details...` to open its `Details` window; `Edit...` on the project's page in `Projects` opens the same window.

The window holds the project's image, its `Short description`, shown on cards and in search, and its `Long description`, shown on the project's overview and to people joining. The image is an icon from `Icon...`, an image already in a database from `From database...`, one from your computer with `Upload...`, or an address typed in `Image address`. `From database...` and `Upload...` take a PNG, JPEG, GIF or WebP image, and only the tenant's owners and administrators have them. `Write with AI` has AI write the long description; it sends the project's name and short description, the website's copy, the personas and up to 40,000 characters of the text files in the project's Development folder, leaving out files and folders named like config or secrets (.env, config, keys, secrets, credentials, tokens, private), to Claude Haiku through CloudBackend's AI service. Click `Save` to keep your changes, or `Cancel`. Only the project's owner and administrators can change them; other members see them read-only.


#### Next

- [Group ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/group_acls)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/configuration>*

---

## Create Group

A project is a [group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/group) directly under the `tenant` group. Groups partition data within the database, creating logical separations for different projects, teams or applications. Projects are created with `New Project` in the [Projects](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects) section. `New group...` in the Identities toolbar creates a group directly in the tenant that is not a project: you name it, pick your alias in it, whether it is public and who can join, and it does not show in the Projects section.

> **Note:** Projects have no sub-projects.

`New Project` first asks what kind of project it is, then for the project's name and the alias you will have in it. Both are required, and the name cannot be the tenant's or that of a project you already have.

The project's image, short description and long description are optional, and can be changed later with `Details...`. `Create` makes the group, with you as its `Owner`, mounts its database under the drive name configured for the project, or else the project's name, with the spaces taken out and a number added when that name is taken, and opens the project in `Projects`. It is listed under `Projects` in the Identities section, where `Project Settings...` changes what each role may do.

#### Next

- [Delete Group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/delete)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/create>*

---

## Delete Group

To delete a project, select it in the `Projects` tree and click `Delete...` under the tree, or right-click the project in the tree and choose `Delete`. A `Delete Project` prompt asks you to confirm with `Delete`, or to stop with `Abort`. Only the `owner` of the project may delete it. Any configuration of the project is deleted with it.

> **Warning:** Deleting a project also deletes all the data stored in its `database`.

#### Next

- [Configure Group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/configuration)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/delete>*

---

## Group ACLs

[Groups](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/group) may be configured with different [ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/acl) to control their users' access to parts of the CloudBackend system. Select a project in the `Projects` tree and click `Project Settings...` under the tree. With `Tenant` selected, the button is called `Tenant Settings...`.

The `Project Settings` window has two parts:

- `Project Information` on the left: the project's `Name`, and its `Type`, which is always `Private`.
- `Properties` on the right: the table `ACL Security Permissions on Entire Project`, with the types `Bans`, `Invitations`, `Subgroups`, `Join`, `Roles`, `Identities` and `Publish`, each with `Read`, `Write`, `Delete` and `Edit`. Hover over a checkbox to see what it does, and select a type to read more about it below the table.

Under the table, the `Enable User Search` toggle sets whether the users of this project can search for other users. `Roles...` at the bottom left opens the `Manage Roles` window for the project, and `OK` closes the window. A changed `Name` renames the project when you click `OK`; as in New Project, it may hold only the letters a-z and A-Z, digits, spaces and hyphens.


### CLI Commands

To see the set group ACLs of a group using the cli:

**CLI Syntax**

```console
groupacl [Name of Group]
```

For more information see:

- [Group ACL Security Information](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-acl)

#### Next

- [Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/group_acls>*

---

## Manage Roles

### Assigning a role to an identity

To give a role to an identity, select `Tenant` in the `Projects` tree, pick `Active`, and click the identity in the Identities table. The `Details` panel for that identity opens on the right. Close it with the ✕ in its top corner.

The panel shows the identity (`First name`, `Last name`, `Username`, `User id`, `E-mail`, `Logins` and `Latest login`) and a `Roles` table with the roles it has. Under the table, pick a role you have created in `Add Role...` and click `Add`. The `Owner` role is not in the list.

The role then shows up in the `Roles` table. A line under the table tells you whether the identity can log in to the database: an identity with no roles cannot, but may log in to deployed applications.

### CLI Commands

To list do:

**CLI Syntax**

```console
roles tenant 
```

For more information see:

- [Group Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-roles)

### Process Development Information

Example adding a role.

**Process Syntax**

```xml
<operation name="groups" value="{{{#IdView#groupTree#@xlink:href}/.index}#index/key[@name='path']/text()}">
  <addRole memberName="{#IdView#members#@name}" roleName="{#IdView#rolePlate#@name}" />
</operation> 
```

#### Next

- [Remove Role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-role)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-roles>*

---

## Remove Identity

### Removing an Identity

To remove an identity, click it in the Identities table to open its `Details` panel, and click `Delete Identity` at the top of the panel. A `Remove Identity` prompt asks you to confirm with `OK`, or to stop with `Cancel`.

> **Warning:** Make sure this is the correct user to be deleted.

Deleted identities are listed when you pick `Deleted` at the top right of the Identities card. A deleted identity has no roles.

### Process Development Information

For more information see:

- deleteUser

#### Next

- [Manage Groups](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-identity>*

---

## Remove Role

### Removing a role from an identity

To take a role away from an identity, open the identity's `Details` panel, click the role in its `Roles` table and click the `Delete` button under the table.

> **Note:** If you removed a role from an identity by mistake, you can add the role to the identity again without any harm done.

### Removing a role from the tenant

To remove a role from the tenant or a project, click `Roles...` to open the `Manage Roles` window and select the role tile. Click `Delete` at the bottom left of the window. A prompt asks "Are you sure you want to delete the role?". When you confirm, the role is **permanently** removed.

> **Warning:** Do not delete a role unless you are sure that the role has first been removed from the ACLs of important `containers` in the database(s). Also make sure that another identity or role has access to those containers or `objects` before you delete the role. Otherwise you might end up with objects or containers that only the `Owner` of the tenant can remove or access.

### CLI Commands

To list do:

**CLI Syntax**

```console
roles tenant 
```

For more information see:

- [Group Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-roles)

### Process Development Information

Example deleting a role.

**Process Syntax**

```xml
<operation name="groups" value="{{{#IdView#groupTree#@xlink:href}/.index}#index/key[@name='path']/text()}">
  <removeRole roleName="{#IdView#rolesGrid#@name}" />
</operation> 
```

#### Next

- [Remove Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-identity)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-role>*

---

## Role ACLs

### Setting group/tenant ACLs for a role

A new role shows up as a tile on the left of the `Manage Roles` window. Select a role, and the `Properties` panel on the right shows its permissions on the project or the tenant (the root group and database) in the table `Role ACL Security Permissions on Group`. The rows are the permission types `Bans`, `Invitations`, `Subgroups`, `Join`, `Roles`, `Identities` and `Publish`; the columns are `Read`, `Write`, `Delete` and `Edit`. A role may be created and left **without any permissions set**, which is how most roles for identities that are not administrators look.

> **Note:** Any identity that has the role can perform all the actions allowed by the role's ACLs on the group where the role belongs, but not on any other group.

These ACL permissions at the group level are quite different from ACL permissions set for the role on a `container` or `object`. That is where a role is used in most cases: to control access to the database through ACLs on `containers` and `objects`. Those ACLs are set in the properties of a container or object in the [Database](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer) section.

> **Note:** To log in to the tool, the identity needs a role with at least ACL read access to `Roles` and `Identities`.

The role permissions in the `Manage Roles` window are more generic and have more to do with managing the tenant or group and its members. **For most roles these permissions are set to none**, that is, the role is given no access to the management of the group or tenant.

The ACL types let role members list (**read**), create (**write**) or remove (**delete**) different parts of your group. For example, the **read** flag on the ACL type `Roles` lets role members list the other roles in the group. The **edit** flag on the ACL type `Roles` allows editing the ACLs for that type for other members of the group. Hover over a checkbox to see what that permission does, and select a permission type in the table to read more about the type below the table.

> **Tip:** To be able to see the `Role`, the ACL for Roles requires at least **read** permission. To be able to see the `tenant database` or `group database`, the ACL for Identities requires at least **read** permission.

> **Tip:** Members pick up any changes the next time they log in.

### CLI Commands

The Roles are in this case treated as `groups` of the tenant. To list do:

**CLI Syntax**

```console
groupacl tenant 
```

For more information see:

- [Group ACL Security Information](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/group-commands/group-acl)

### Process Development Information

Example setting ACL for a role.

**Process Syntax**

```xml
<operation name="groups" value="{{{#IdView#groupTree#@xlink:href}/.index}#index/key[@name='path']/text()}">
  <acl type="Identities">
    <role name="{$roleName}" read='1' write='0' delete='0' changeACL='0' />
  </acl>
</operation> 
```

#### Next

- [Manage Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-roles)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/role-acls>*

---
