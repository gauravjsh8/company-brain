Company Brain – Windows Desktop Client

Overview

The Company Brain desktop client is a Windows application developed for Ember Island IT Services using Electron.

It provides a dedicated desktop interface to the existing Company Brain web application hosted on the team's server infrastructure.

Features

Search customers by organisation name or customer ID.

Search laptops by device ID.

View customer records, associated laptops and support tickets.

View support agreements in PDF format.

Search and display Markdown support guides.

Display connection errors with a retry option.

Install and launch the application using a Windows desktop shortcut.

Technologies

Electron

Node.js

JavaScript

HTML and CSS

Electron Builder

NSIS Windows installer

Architecture

The desktop client reuses the existing hosted frontend and communicates indirectly with the backend API and central database.

No separate database or backend service is required for the desktop application.

Updates to the hosted frontend become available to the desktop client without rebuilding the installer, provided they remain compatible with the client.

Requirements

Windows

Node.js and npm for development and building

Network access to the Company Brain server

Configuration

The server address is defined in config.json.

Update the serverUrl property to match the deployed Company Brain server before running or building the application.
Configuration

The server address is defined in config.json.

Update the serverUrl property to match the deployed Company Brain server before running or building the application.

Development

From the repository root, navigate to the desktop directory:

cd desktop

Install dependencies:

npm.cmd ci

Start the application:

npm.cmd start

Build the Windows Installer

Run:

npm.cmd run dist

The generated installer is located in the release directory.

Run the installer and follow the installation wizard. Once installed, Company Brain can be launched directly from the Windows desktop or Start menu without requiring Node.js, VS Code or PowerShell.

The installer is currently unsigned, so Windows may display a security warning.
Configuration

The server address is defined in config.json.

Update the serverUrl property to match the deployed Company Brain server before running or building the application.

Development

From the repository root, navigate to the desktop directory:

cd desktop

Install dependencies:

npm.cmd ci

Start the application:

npm.cmd start

Build the Windows Installer

Run:

npm.cmd run dist

The generated installer is located in the release directory.

Run the installer and follow the installation wizard. Once installed, Company Brain can be launched directly from the Windows desktop or Start menu without requiring Node.js, VS Code or PowerShell.

The installer is currently unsigned, so Windows may display a security warning.

Security

The desktop application implements the following security measures:

Disabled Node.js integration in renderer windows.

Enabled context isolation.

Enabled renderer sandboxing.

Trusted-origin navigation restrictions.

Redirect and child window navigation protection.

Restricted browser permissions.

Validated IPC requests for connection retries.

External HTTPS links opened in the default browser.

These measures provide basic desktop application hardening and do not replace a complete security audit.