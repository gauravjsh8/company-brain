
const { app, BrowserWindow, shell, ipcMain, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const config = require("./config.json");

const serverUrl = new URL(config.serverUrl);
const offlinePath = path.join(__dirname, "offline.html");
const offlineUrl = pathToFileURL(offlinePath).href;

let mainWindow;

function isTrustedUrl(url) {
    try {
        const target = new URL(url);

        return (
            ["http:", "https:"].includes(target.protocol) &&
            target.origin === serverUrl.origin
        );
    } catch {
        return false;
    }
}

function protectNavigation(contents) {
    contents.on("will-navigate", (event, url) => {
        if (!isTrustedUrl(url)) {
            event.preventDefault();
        }
    });

    contents.on("will-redirect", (event, url) => {
        if (!isTrustedUrl(url)) {
            event.preventDefault();
        }
    });

    contents.setWindowOpenHandler(({ url }) => {
        if (isTrustedUrl(url)) {
            return {
                action: "allow",
                overrideBrowserWindowOptions: {
                    autoHideMenuBar: true,
                    icon: path.join(__dirname, "assets", "icon.ico"),
                    webPreferences: {
                        nodeIntegration: false,
                        contextIsolation: true,
                        sandbox: true
                    }
                }
            };
        }

        try {
            if (new URL(url).protocol === "https:") {
                shell.openExternal(url).catch(console.error);
            }
        } catch {
            // Invalid URLs are blocked.
        }

        return { action: "deny" };
    });

    contents.on("did-create-window", (childWindow) => {
        protectNavigation(childWindow.webContents);
    });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        title: "Company Brain",
        icon: path.join(__dirname, "assets", "icon.ico"),
        autoHideMenuBar: true,
        backgroundColor: "#f4f6f8",

        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            preload: path.join(__dirname, "preload.cjs")
        }
    });

    protectNavigation(mainWindow.webContents);

    mainWindow.webContents.on(
        "did-fail-load",
        (event, errorCode, description, url, isMainFrame) => {
            if (
                isMainFrame &&
                errorCode !== -3 &&
                isTrustedUrl(url)
            ) {
                mainWindow.loadFile(offlinePath).catch(console.error);
            }
        }
    );

    mainWindow.loadURL(serverUrl.href).catch(() => {});

    mainWindow.on("closed", () => {
        mainWindow = null;
    });
}

ipcMain.handle("retry-connection", async (event) => {
    if (
        !mainWindow ||
        event.sender !== mainWindow.webContents ||
        event.senderFrame?.url !== offlineUrl
    ) {
        return;
    }

    try {
        await mainWindow.loadURL(serverUrl.href);
    } catch {
        // Connection failure is handled by did-fail-load.
    }
});

app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler(
        (webContents, permission, callback) => {
            callback(false);
        }
    );

    session.defaultSession.setPermissionCheckHandler(
        () => false
    );

    createWindow();
});

app.on("window-all-closed", () => {
    app.quit();
});
