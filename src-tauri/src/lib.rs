use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager, State, WindowEvent,
};

struct TrayState {
    is_quitting: AtomicBool,
    toggle_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    tray: Mutex<Option<TrayIcon<tauri::Wry>>>,
}

impl Default for TrayState {
    fn default() -> Self {
        Self {
            is_quitting: AtomicBool::new(false),
            toggle_item: Mutex::new(None),
            tray: Mutex::new(None),
        }
    }
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn set_tray_timer_state(
    state: State<'_, TrayState>,
    is_running: bool,
    is_paused: bool,
    tooltip: String,
) {
    if let Ok(guard) = state.toggle_item.lock() {
        if let Some(item) = guard.as_ref() {
            let label = if is_running {
                "Pause Timer"
            } else if is_paused {
                "Resume Timer"
            } else {
                "Start Timer"
            };
            let _ = item.set_text(label);
        }
    }

    if let Ok(guard) = state.tray.lock() {
        if let Some(tray) = guard.as_ref() {
            let _ = tray.set_tooltip(Some(&tooltip));
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(TrayState::default())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![set_tray_timer_state])
        .setup(|app| {
            let show_item = MenuItem::with_id(app, "show", "Show Pace Amigo", true, None::<&str>)?;
            let toggle_item =
                MenuItem::with_id(app, "toggle", "Start Timer", true, None::<&str>)?;
            let separator = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&show_item, &toggle_item, &separator, &quit_item])?;

            let icon = app.default_window_icon().cloned();
            let mut tray_builder = TrayIconBuilder::with_id("main-tray")
                .menu(&menu)
                .tooltip("Pace Amigo")
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => show_main_window(app),
                    "toggle" => {
                        let _ = app.emit("tray-toggle-timer", ());
                    }
                    "quit" => {
                        app.state::<TrayState>()
                            .is_quitting
                            .store(true, Ordering::SeqCst);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main_window(tray.app_handle());
                    }
                });

            if let Some(icon_img) = icon {
                tray_builder = tray_builder.icon(icon_img);
            }

            let tray = tray_builder.build(app)?;

            let state = app.state::<TrayState>();
            if let Ok(mut guard) = state.toggle_item.lock() {
                *guard = Some(toggle_item);
            }
            if let Ok(mut guard) = state.tray.lock() {
                *guard = Some(tray);
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let is_quitting = window
                    .app_handle()
                    .state::<TrayState>()
                    .is_quitting
                    .load(Ordering::SeqCst);
                if !is_quitting {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Pace Amigo");
}
