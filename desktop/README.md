# Company Brain – Desktop Client

## Overview

The Company Brain desktop client is a Windows application developed using Electron for the Ember Island IT Services group project.

The application provides desktop access to the existing Company Brain web interface hosted on the team's Proxmox server infrastructure. It reuses the existing frontend, backend API and central database without requiring a separate backend or local database.

## Features

- Search customers by organisation name or customer ID.
- Search laptops by device ID.
- View customer information, laptops and support tickets.
- Open support agreements in PDF format.
- Search and display Markdown support guides.
- Handle server connection failures with a retry option.
- Launch directly from the Windows desktop or Start menu.
- Custom application icon and Windows installer.

## Technologies Used

| Technology | Purpose |
|---|---|
| Electron | Windows desktop application |
| Node.js | Application runtime and development |
| JavaScript | Application logic |
| HTML and CSS | Connection error interface |
| Electron Builder | Application packaging |
| NSIS | Windows installer |

## Architecture

The desktop client connects to the existing hosted frontend.

```text
Windows Desktop Client (Electron)
              |
        Hosted Frontend
              |
          Backend API
              |
       Central Database
```

Changes to the hosted frontend are automatically available in the desktop application, provided they remain compatible with the client.

## Requirements

- Windows 10 or Windows 11
- Node.js and npm for development and building
- Network access to the Company Brain server
- VPN connection if required

## Configuration

The server address is stored in `config.json`.

Update the `serverUrl` value to match the deployed Company Brain server before running or building the application.

## Running the Application

Open a terminal in the repository and navigate to the desktop directory:

```powershell
cd desktop
```

Install the required dependencies:

```powershell
npm.cmd ci
```

Start the application:

```powershell
npm.cmd start
```

## Building the Windows Installer

To generate the Windows installer, run:

```powershell
npm.cmd run dist
```

The installer will be generated in the `release/` directory.

Run the generated `.exe` file and follow the installation instructions.

Once installed, the application can be launched directly from the desktop or Start menu without requiring Node.js, VS Code or PowerShell.

The installer is currently unsigned, so Windows may display a security warning.

## Project Structure

```text
desktop/
├── assets/
│   └── icon.ico
├── main.cjs
├── preload.cjs
├── config.json
├── offline.html
├── package.json
├── package-lock.json
├── electron-builder.yml
├── .gitignore
└── README.md
```

## Security

The desktop client implements basic Electron security measures:

- Disabled Node.js integration in renderer windows.
- Enabled context isolation and sandboxing.
- Restricted navigation to the configured server origin.
- Redirect and child window navigation protection.
- Restricted browser permissions.
- Validated IPC communication for connection retries.
- External HTTPS links opened in the default browser.

These measures provide basic application hardening rather than a complete security audit.

## Testing

The following functionality has been successfully tested:

- Application startup.
- Customer search.
- Laptop search using device ID LT-1042.
- PDF support agreement viewing.
- Markdown support guide viewing.
- Connection error handling and retry functionality.
- Windows installer generation and installation.
- Launching from the Windows desktop shortcut.
- Building and running from the shared project repository.

## Limitations

The application requires a network connection to the hosted Company Brain server. Offline access to customer records, support agreements and support guides is not supported.

## Version

1.0.0

Developed as part of the Company Brain group project for Ember Island IT Services.
