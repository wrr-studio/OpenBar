// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Vorssaint

//! The settings window, opened from the tray or the island's gear.

use tauri::{AppHandle, Manager, Runtime, WebviewUrl, WebviewWindowBuilder};

pub const LABEL: &str = "settings";

/// Opens (or brings forward) the settings window. On Windows a webview
/// built on the thread that runs the event loop never loads (Tauri's
/// synchronous-command deadlock), so the building happens on a worker.
pub fn open<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move { show(&app, None) });
}

/// The same, on a page of its own when the window is not open yet: the first
/// launch opens "start" (settings/main.tsx), a window already open stays on its page.
pub fn open_at<R: Runtime>(app: &AppHandle<R>, page: &'static str) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move { show(&app, Some(page)) });
}

/// The window's address; `page` is a name from the page list, never text from outside.
fn address(page: Option<&str>) -> String {
    match page {
        Some(page) => format!("settings.html#{page}"),
        None => "settings.html".into(),
    }
}

fn show<R: Runtime>(app: &AppHandle<R>, page: Option<&str>) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    let _ = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App(address(page).into()))
        .title(format!(
            "Openbar — {}",
            crate::locale::text(app, "settings").trim_end_matches('…')
        ))
        .inner_size(860.0, 620.0)
        .min_inner_size(720.0, 480.0)
        .center()
        .build();
}

#[tauri::command]
pub async fn open_settings<R: Runtime>(app: AppHandle<R>) {
    show(&app, None);
}

#[cfg(test)]
mod tests {
    use super::address;

    #[test]
    fn the_window_opens_on_a_page_only_when_it_is_asked_to() {
        assert_eq!(address(None), "settings.html");
        assert_eq!(address(Some("start")), "settings.html#start");
    }
}
