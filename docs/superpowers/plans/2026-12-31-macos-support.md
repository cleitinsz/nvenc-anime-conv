# macOS Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rodar o app em Macs Apple Silicon com VideoToolbox, mantendo NVENC no Windows.
**Architecture:** As diferenças de encoder ficam em módulos puros de `src/utils/`; `main.js` escolhe pelo `process.platform` e informa o renderer.
**Tech Stack:** Electron 45, Jest, ffmpeg 5.1+.
**Spec:** `docs/superpowers/specs/2026-12-31-macos-support-design.md`

## Global Constraints
- Argumentos NVENC no Windows iguais aos atuais, exceto `-vsync 0` → `-fps_mode passthrough`.
- Dependências externas (`fs`, `path`, `spawn`, `env`) injetadas, como no resto de `src/utils/`.

## Review Focus
- Config com `nvenc` aberta no Mac: vira `videotoolbox` com qualidade convertida (Task 1).
- Config já convertida reaberta: valores não mudam de novo (Task 1).
- App aberto pelo Finder, sem Homebrew no PATH: ffmpeg é encontrado (Task 3).
- ffmpeg ausente: aviso, sem crash nem scan travado (Task 3).
- Pasta em disco somente leitura: scan termina e avisa (Task 4).

### Task 1: Encoder por sistema
**Files:** `src/utils/encoders.js`, `src/utils/presets.js`, `tests/encoders.test.js`, `tests/presets.test.js`
**Produces:** `gpuEncoderFor(platform)`, `cqToVtQuality(cq)`, `vtQualityToCq(q)`, `adaptEncoderFields(fields, gpuEncoder)`, `builtinPresetsFor(gpuEncoder)`
- [x] Testes: 28→65, 26→68, 24→71, 22→74, 32→59; `cpu` intacto; idempotência; ida e volta
- [x] Implementar e rodar `npx jest tests/encoders.test.js tests/presets.test.js`

### Task 2: Argumentos do ffmpeg
**Files:** `src/utils/ffmpegArgs.js`, `tests/ffmpegArgs.test.js`
**Produces:** `buildArgsVT(item, config)`; `buildArgs`/`buildPreviewArgs` aceitam `videotoolbox`
- [x] Testes: `-q:v` por altura, sem opções NVENC, `-fps_mode passthrough`, preview = encode real
- [x] Implementar e rodar `npx jest tests/ffmpegArgs.test.js`

### Task 3: Localizar ffmpeg
**Files:** `src/utils/ffmpegBinary.js`, `main.js`, `tests/ffmpegBinary.test.js`
**Produces:** `resolveBinary(name, { env, platform, fs, path })`, `canRun(bin, spawn)`
- [x] Testes: PATH tem prioridade; Homebrew como reserva no Mac; nome puro se não achar; `canRun` falso em ENOENT
- [x] Implementar, tratar `error` em todos os spawns e avisar no boot e no scan

### Task 4: Scan
**Files:** `src/utils/scanRules.js`, `main.js`, `tests/scanRules.test.js`
**Produces:** `isAppleDouble(name)`, `isWritableTarget(dir, fs, path)`
- [x] Testes: `._ep.mkv` ignorado; pasta inexistente avaliada pelo ancestral; EROFS → falso
- [x] Implementar e mover o `mkdir` da saída para `startSlot`

### Task 5: Interface e build
**Files:** `index.html`, `preload.js`, `main.js`, `package.json`, `README.md`, `CLAUDE.md`
- [x] Painel, textos e cabeçalho por sistema; `build:mac`; Electron 45
- [x] Validar no app real: scan, conversão GPU e CPU, preview, PARAR, `.dmg`
