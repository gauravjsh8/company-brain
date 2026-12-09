const { contextBridge, ipcRenderer } = require("electron");

if (window.location.protocol === "file:") {
    contextBridge.exposeInMainWorld("companyBrain", {
        retryConnection: () =>
            ipcRenderer.invoke("retry-connection")
    });
}