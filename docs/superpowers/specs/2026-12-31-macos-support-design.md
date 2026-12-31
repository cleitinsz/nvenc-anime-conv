# Suporte a macOS — Design

**Data:** 2026-12-31 · **Status:** Aprovado

## Objetivo
Rodar o app em Macs Apple Silicon com encode por hardware, no mesmo código, sem mudar o comportamento NVENC no Windows.

## Decisões
- **Encoder:** novo valor `encoder: "videotoolbox"` (`hevc_videotoolbox`, Main 10, `-q:v`). No macOS ele substitui `nvenc` em config, presets prontos e presets salvos; no Windows ocorre o inverso.
- **Qualidade:** `-q:v` vai de 1 a 100 e maior = melhor. Conversão a partir do CQ: `q = 65 + (28 - cq) * 1.5`, arredondada e limitada a 1–100.
- **Interface no Mac:** botão GPU mostra "Apple"; somem os presets p4–p7 e o índice de GPU; textos citam Finder; sem a reserva de 250 px dos botões do Windows.
- **ffmpeg:** procurado no PATH e, no macOS, também em `/opt/homebrew/bin`, `/usr/local/bin` e `/opt/local/bin`. Ausência gera aviso com instrução, nunca crash (backlog #07).
- **Scan:** ignora arquivos `._*`; avisa quando o destino é somente leitura; a pasta de saída só é criada ao converter.
- **`-vsync 0` → `-fps_mode passthrough`** (a opção antiga não existe no ffmpeg 9.1). Exige ffmpeg 5.1+.
- **Electron 31 → 45:** o macOS 27 bloqueia o Electron 31.7.7 oficial como malware (hash conferido com o SHASUMS256 do projeto).
- **Build:** `npm run build:mac` gera `.dmg` arm64 sem assinatura Developer ID.

## Calibração (M1 Pro, 1080p, perfil anime, 2 cenas de 2 s)
Cenas montadas a partir de `assets/visual_compare_2.png` com movimento e grão, fonte H.264 CRF 18. É uma aproximação, não um episódio real.

| Encode | VMAF | Bitrate vs. fonte |
|---|---|---|
| x265 CRF 20 (padrão CPU do app) | 96,4 | 29–31% |
| x265 CRF 24 | 95,1 | 15–17% |
| VideoToolbox q59 | 92,9 | 22–23% |
| **VideoToolbox q65 (padrão HD)** | 94,8 | 32–35% |
| VideoToolbox q68 (padrão SD) | 95,5 | 42–47% |

## Alternativas descartadas
- **Fork só para Mac:** duplicaria correções futuras.
- **Só x265 no Mac:** comprime melhor, mas perde a velocidade do hardware. Continua disponível no modo CPU.

## Fora do escopo
GPU em Mac Intel (não aceita `-q:v`; usar CPU), assinatura/notarização da Apple e demais itens do backlog.
