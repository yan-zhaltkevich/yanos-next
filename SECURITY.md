# Security

YanOS keeps people's files and accounts, so problems with it matter.

## Reporting a problem

Please **don't open a public issue** for a security problem. Use GitHub's private report instead:
**Security → Report a vulnerability** on this repository. Say what you found, how to reproduce it, and what it lets someone do.
You'll get an answer as soon as possible, and credit in the fix if you want it.

## What counts

Anything that lets someone:

- read, change or delete another person's files, music, app data or account;
- act as another person, link a Telegram account to someone else's YanOS, or get admin+ without being the owner;
- break out of the app box: reach YanOS, its sign-in or the API from a published app;
- make the bot or the API do something for someone it shouldn't;
- get a secret out of the server.

Out of scope: the public Firebase web config (it is public by design), and problems in apps
people upload (report those to the app's author, or to the owner through an issue so the app can be hidden).

## How YanOS is protected

The short version is in the README under *Security model*: every check happens on the server, secrets live only in Worker
secrets, uploaded apps run on another origin in a sandboxed frame, and download links are signed and expire.
