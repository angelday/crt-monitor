// The app that carries the CRT Monitor Safari extension. macOS installs a Safari
// Web Extension only inside an app, so this app exists to be opened once: that
// registers the extension, and its one window shows whether the extension is
// on and opens Safari's settings at it. The extension does not need the app
// afterwards.

import AppKit
import SwiftUI

@main
struct CRTMonitorApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        Window("CRT Monitor for Safari", id: "setup") {
            SetupView()
        }
        .windowResizability(.contentSize)
        .commands {
            CommandGroup(replacing: .newItem) {}
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}
