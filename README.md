# NVENC Anime Converter — GUI v6

Electron GUI for anime conversion to H.265 using the GPU: NVIDIA NVENC on Windows, Apple VideoToolbox on macOS.

### Home Screen
![Project preview](assets/home.png)
### Processing Screen
![Project preview](assets/processing.png)
### Final Screen
![Project preview](assets/final.png)
### Visual Comparison
![Visual comparison 1](assets/visual_compare_1.png)
![Visual comparison 2](assets/visual_compare_2.png)
### English UI
![English interface](assets/en.png)

## Requirements

- Node.js 22.12+ → https://nodejs.org
- ffmpeg + ffprobe 5.1 or newer
- **Windows 10/11:** ffmpeg in PATH → https://ffmpeg.org/download.html, and an NVIDIA GPU with NVENC (GTX 900+ / RTX)
- **macOS (Apple Silicon):** `brew install ffmpeg`. Homebrew and MacPorts folders are searched automatically

CPU mode (x265) works without a supported GPU.

## Installation

```bash
# 1. Install dependencies (once only)
npm install

# 2. Run the app
npm start
```

## Build

```bash
npm run build        # Windows: installable .exe
npm run build:mac    # macOS: .dmg for Apple Silicon
# Output in: dist/
```

The `.dmg` is not notarized by Apple, so other Macs may block the first launch.

## Structure

```
nvenc-gui/
  main.js       ← Electron main process (ffmpeg job pool)
  preload.js    ← Secure IPC bridge
  index.html    ← React UI (no bundler)
  package.json
```

## How to use

1. Click **CHANGE FOLDER** or the button on the home screen
2. Wait for automatic scan (ffprobe reads metadata from each file)
3. Adjust settings in the left panel
4. Click **▶ START**
5. Follow real-time progress in the slot bars and **Log** tab

## Settings

| Setting | Description |
|---|---|
| Parallel jobs | 1–3 simultaneous conversions (max 3 on consumer NVIDIA GPUs) |
| Preset | p4 (fast) → p7 (slow/better compression). Windows only |
| GPU | GPU index (0 = primary). Windows only |
| CQ HD/SD | Quality by resolution — lower = better quality |
| Q HD/SD | macOS GPU quality (1–100) — **higher** = better quality |
| Delete original | Removes source file after successful conversion |