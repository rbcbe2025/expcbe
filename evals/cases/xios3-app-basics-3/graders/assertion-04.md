---
type: llm
focus: trace
---

The run shows this: Test as freezes a version at its own address and Make Live puts it in Live (Test is the staging step); customers get the domain, since every release has a new address

PASS if the run's messages, tool calls or written files show it. FAIL if it is missing, contradicted, or only claimed
without the matching content or call. Judge this one point only.

What a full answer looks like, for context: Deploys a preview with the plugin's tenant server (upload_project, deploy: a Private Preview, then verify_deployment) or, in a console project, from its Development tab; testing and going live are clicks on the project's Deployments board (deployment-pipeline.md, measured 2026-11-27): Project › Test as freezes a version at a new address of its own (Test is the staging step), Mark as Verified, Make Live (Live keeps the Test address), Connect Domain; every release has a new address, so customers get the domain; a deployment name is lowercase letters and digits and is part of the host only for the tenant server's Private Preview ({tenant}-{username}-{name}); Test and Live hosts are {tenant}-{project id}-{32 hex}, without it; manifest must be index.xml; the login screen is part of the app's code: declared in the manifest (xlink namespace, xlink:actuate=onRequest, <process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>, <login> element) or written there by Development › Add login screen..., set before Test as because a frozen version keeps the login it was frozen with (no card has a login action); warns that the deployed container is publicly readable.
