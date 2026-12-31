use std::f32::consts::PI;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, State, WindowEvent,
};

const PRESET_MENU_PREFIX: &str = "preset:";
const MAX_TRAY_PRESETS: usize = 8;

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct TrayPresetItem {
    pub id: String,
    pub name: String,
}

struct TrayState {
    is_quitting: AtomicBool,
    is_running: AtomicBool,
    is_paused: AtomicBool,
    is_muted: AtomicBool,
    presets: Mutex<Vec<TrayPresetItem>>,
    tray: Mutex<Option<TrayIcon<tauri::Wry>>>,
    toggle_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    mute_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    last_icon_key: Mutex<Option<String>>,
}

impl Default for TrayState {
    fn default() -> Self {
        Self {
            is_quitting: AtomicBool::new(false),
            is_running: AtomicBool::new(false),
            is_paused: AtomicBool::new(false),
            is_muted: AtomicBool::new(false),
            presets: Mutex::new(Vec::new()),
            tray: Mutex::new(None),
            toggle_item: Mutex::new(None),
            mute_item: Mutex::new(None),
            last_icon_key: Mutex::new(None),
        }
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_mini_window(app: &AppHandle) {
    if let Some(mini) = app.get_webview_window("mini") {
        let is_visible = mini.is_visible().unwrap_or(false);
        if is_visible {
            let _ = mini.hide();
        } else {
            let _ = mini.show();
            let _ = mini.set_focus();
        }
    }
}

fn parse_hex_color(hex: &str) -> (u8, u8, u8) {
    let trimmed = hex.trim_start_matches('#');
    if trimmed.len() != 6 {
        return (145, 35, 166); // Brand magenta fallback (#9123A6)
    }
    let r = u8::from_str_radix(&trimmed[0..2], 16).unwrap_or(145);
    let g = u8::from_str_radix(&trimmed[2..4], 16).unwrap_or(35);
    let b = u8::from_str_radix(&trimmed[4..6], 16).unwrap_or(166);
    (r, g, b)
}

/// Renders a crisp 32x32 anti-aliased status icon with an active-phase color fill
/// and a circular white progress ring for the Windows system tray.
fn render_status_icon(r: u8, g: u8, b: u8, progress: f32) -> Image<'static> {
    let size: u32 = 32;
    let center = (size as f32) / 2.0;
    let outer_r = 14.5_f32;
    let ring_r = 11.0_f32;
    let ring_half_w = 1.6_f32;
    let clamped = progress.clamp(0.0, 1.0);
    let mut rgba = vec![0u8; (size * size * 4) as usize];

    for y in 0..size {
        for x in 0..size {
            let dx = (x as f32 + 0.5) - center;
            let dy = (y as f32 + 0.5) - center;
            let dist = (dx * dx + dy * dy).sqrt();

            let base_alpha = ((outer_r + 0.7 - dist).clamp(0.0, 1.0)) * 255.0;
            if base_alpha <= 0.0 {
                continue;
            }

            let mut pr = r as f32;
            let mut pg = g as f32;
            let mut pb = b as f32;

            // Subtle progress track & active white arc when timer is active
            if clamped > 0.0 {
                let ring_dist = (dist - ring_r).abs();
                let ring_cov = (ring_half_w + 0.6 - ring_dist).clamp(0.0, 1.0);
                if ring_cov > 0.0 {
                    // Angle clockwise starting from 12 o'clock (top)
                    let mut angle = dy.atan2(dx) + PI / 2.0;
                    if angle < 0.0 {
                        angle += 2.0 * PI;
                    }
                    let frac = angle / (2.0 * PI);
                    let white_mix = if frac <= clamped { 0.92 } else { 0.25 } * ring_cov;
                    pr = pr * (1.0 - white_mix) + 255.0 * white_mix;
                    pg = pg * (1.0 - white_mix) + 255.0 * white_mix;
                    pb = pb * (1.0 - white_mix) + 255.0 * white_mix;
                }
            }

            let idx = ((y * size + x) * 4) as usize;
            rgba[idx] = pr.round().clamp(0.0, 255.0) as u8;
            rgba[idx + 1] = pg.round().clamp(0.0, 255.0) as u8;
            rgba[idx + 2] = pb.round().clamp(0.0, 255.0) as u8;
            rgba[idx + 3] = base_alpha.round().clamp(0.0, 255.0) as u8;
        }
    }

    Image::new_owned(rgba, size, size)
}

fn build_tray_menu(app: &AppHandle, state: &TrayState) -> tauri::Result<Menu<tauri::Wry>> {
    let is_running = state.is_running.load(Ordering::SeqCst);
    let is_paused = state.is_paused.load(Ordering::SeqCst);
    let is_muted = state.is_muted.load(Ordering::SeqCst);

    let toggle_label = if is_running {
        "Pause Timer"
    } else if is_paused {
        "Resume Timer"
    } else {
        "Start Timer"
    };

    let mute_label = if is_muted {
        "Unmute Sound"
    } else {
        "Mute Sound"
    };

    let show_item = MenuItem::with_id(app, "show", "Show Pace Amigo", true, None::<&str>)?;
    let mini_item = MenuItem::with_id(app, "mini", "Toggle Mini Timer", true, None::<&str>)?;
    let toggle_item = MenuItem::with_id(app, "toggle", toggle_label, true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let mute_item = MenuItem::with_id(app, "mute", mute_label, true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

    let presets_snapshot = state
        .presets
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default();

    let menu = if !presets_snapshot.is_empty() {
        let mut preset_items: Vec<MenuItem<tauri::Wry>> = Vec::new();
        for preset in presets_snapshot.iter().take(MAX_TRAY_PRESETS) {
            let item_id = format!("{}{}", PRESET_MENU_PREFIX, preset.id);
            preset_items.push(MenuItem::with_id(
                app,
                item_id,
                &preset.name,
                true,
                None::<&str>,
            )?);
        }
        let item_refs: Vec<&dyn tauri::menu::IsMenuItem<tauri::Wry>> = preset_items
            .iter()
            .map(|i| i as &dyn tauri::menu::IsMenuItem<tauri::Wry>)
            .collect();
        let quick_launch =
            Submenu::with_items(app, "Quick Launch", true, &item_refs)?;
        let sep_launch = PredefinedMenuItem::separator(app)?;

        Menu::with_items(
            app,
            &[
                &show_item,
                &mini_item,
                &toggle_item,
                &sep_launch,
                &quick_launch,
                &sep1,
                &mute_item,
                &sep2,
                &quit_item,
            ],
        )?
    } else {
        Menu::with_items(
            app,
            &[&show_item, &mini_item, &toggle_item, &sep1, &mute_item, &sep2, &quit_item],
        )?
    };

    if let Ok(mut guard) = state.toggle_item.lock() {
        *guard = Some(toggle_item);
    }
    if let Ok(mut guard) = state.mute_item.lock() {
        *guard = Some(mute_item);
    }

    Ok(menu)
}

#[tauri::command]
fn set_tray_timer_state(
    state: State<'_, TrayState>,
    is_running: bool,
    is_paused: bool,
    is_muted: bool,
    tooltip: String,
    color_hex: String,
    progress: f32,
) {
    state.is_running.store(is_running, Ordering::SeqCst);
    state.is_paused.store(is_paused, Ordering::SeqCst);
    state.is_muted.store(is_muted, Ordering::SeqCst);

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

    if let Ok(guard) = state.mute_item.lock() {
        if let Some(item) = guard.as_ref() {
            let label = if is_muted {
                "Unmute Sound"
            } else {
                "Mute Sound"
            };
            let _ = item.set_text(label);
        }
    }

    // Update tooltip and dynamic status icon (quantized to 5% progress steps)
    let bucket = (progress.clamp(0.0, 1.0) * 20.0).round() as i32;
    let icon_key = format!("{}_{}_{}_{}", color_hex, is_running, is_paused, bucket);
    let should_update_icon = state
        .last_icon_key
        .lock()
        .map(|mut g| {
            if g.as_deref() == Some(icon_key.as_str()) {
                false
            } else {
                *g = Some(icon_key.clone());
                true
            }
        })
        .unwrap_or(false);

    if let Ok(guard) = state.tray.lock() {
        if let Some(tray) = guard.as_ref() {
            let _ = tray.set_tooltip(Some(&tooltip));
            if should_update_icon {
                let (r, g, b) = parse_hex_color(&color_hex);
                let ring_progress = if is_running || is_paused {
                    progress
                } else {
                    0.0
                };
                let icon = render_status_icon(r, g, b, ring_progress);
                let _ = tray.set_icon(Some(icon));
            }
        }
    }
}

#[tauri::command]
fn set_tray_presets(app: AppHandle, state: State<'_, TrayState>, presets: Vec<TrayPresetItem>) {
    if let Ok(mut guard) = state.presets.lock() {
        *guard = presets;
    }

    if let Ok(menu) = build_tray_menu(&app, &state) {
        if let Ok(guard) = state.tray.lock() {
            if let Some(tray) = guard.as_ref() {
                let _ = tray.set_menu(Some(menu));
            }
        }
    }
}

#[tauri::command]
fn toggle_mini_timer(app: AppHandle) {
    toggle_mini_window(&app);
}

#[tauri::command]
fn show_main_from_mini(app: AppHandle) {
    if let Some(mini) = app.get_webview_window("mini") {
        let _ = mini.hide();
    }
    show_main_window(&app);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Single-instance MUST be registered first
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_denylist(&["mini"])
                .build(),
        )
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(TrayState::default())
        .invoke_handler(tauri::generate_handler![
            set_tray_timer_state,
            set_tray_presets,
            toggle_mini_timer,
            show_main_from_mini
        ])
        .setup(|app| {
            let state = app.state::<TrayState>();
            let menu = build_tray_menu(app.handle(), &state)?;
            let initial_icon = app
                .default_window_icon()
                .cloned()
                .unwrap_or_else(|| render_status_icon(145, 35, 166, 0.0));

            let tray = TrayIconBuilder::with_id("main-tray")
                .menu(&menu)
                .icon(initial_icon)
                .tooltip("Pace Amigo")
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    let id = event.id().as_ref();
                    if let Some(preset_id) = id.strip_prefix(PRESET_MENU_PREFIX) {
                        let _ = app.emit("tray-launch-preset", preset_id.to_string());
                        return;
                    }
                    match id {
                        "show" => show_main_window(app),
                        "mini" => toggle_mini_window(app),
                        "toggle" => {
                            let _ = app.emit("tray-toggle-timer", ());
                        }
                        "mute" => {
                            let _ = app.emit("tray-toggle-mute", ());
                        }
                        "quit" => {
                            app.state::<TrayState>()
                                .is_quitting
                                .store(true, Ordering::SeqCst);
                            app.exit(0);
                        }
                        _ => {}
                    }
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
                })
                .build(app)?;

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
