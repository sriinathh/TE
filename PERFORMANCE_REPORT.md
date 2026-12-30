# Telangana Echo Media — Performance Report (v3.0)

## Test Environment
- **Runtime:** Node.js `v24.20.0` (Windows, single process, zero npm deps)
- **Database:** SQLite WAL (`telangana_echo.db`, ~468 KB)
- **Target:** Isolated server instance on `http://127.0.0.1:3097`
- **Memory Footprint:** RSS **60.3 MB** after test suite & benchmarks
- **Optimizations Enabled:** Built-in `node:zlib` `gzip` compression (level 6, threshold > 1 KB), weak `ETag` + `304 Not Modified` on static assets, indexed SQLite lookups (`idx_id_cards_token`, `idx_audio_plays_created`), paginated `/api/v1/articles`, `Cache-Control` headers, graceful shutdown.

## Measured Load Benchmark Results

| Endpoint | Concurrency | Requests | Throughput (req/s) | P50 | P95 | P99 | Errors |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `GET /api/v1/articles?limit=10` | 50 | 200 | **1,161 req/s** | 33.4 ms | 68.7 ms | 72.0 ms | **0** |
| `GET /api/verify/TE-ADMIN-0001` | 100 | 300 | **1,891 req/s** | 48.6 ms | 73.2 ms | 77.2 ms | **0** |
| `GET /api/v1/articles?limit=10` | 250 | 500 | **1,773 req/s** | 106.1 ms | 145.8 ms | 153.2 ms | **0** |
| `GET /api/verify/TE-ADMIN-0001` | 500 | 500 | **2,826 req/s** | 139.8 ms | 152.7 ms | 154.1 ms | **0** |

## Compression & Caching Verification
- `GET /api/bootstrap?vid=gz-check` (`Accept-Encoding: gzip`) → `content-encoding: gzip` (**PASS**)
- `GET /styles.css` ETag revalidation (`If-None-Match`) → `HTTP 304 Not Modified` (**PASS**)

## Notes on Real-World Production Scale
Synthetic localhost benchmarks reflect loopback HTTP + SQLite latency without public TLS, WAN RTT, or external AI/TTS latency. To sustain **1,000+ concurrent public readers**, deploy behind a CDN / reverse proxy (Nginx/Cloudflare) caching static assets, RSS/sitemaps, and public article HTML.
