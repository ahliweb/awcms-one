# bukti nilai template lintas profil AWCMS-One

Version: v0.1.0  
Last updated: 2026-12-26  
Status: PROPOSED — F0/REF research; no runtime execution  
Changeset: initial evidence protocol and case  
Repository/base: `ahliweb/awcms-one@caaef3f9cfde053f115a62997e70f360c19ad9c8`  
Issue: #779; related: #629; ADR-0024, ADR-0021, docs/status.md

## Tujuan dan ruang lingkup

Definisikan perbandingan biaya dan lead time inisialisasi template tanpa menyentuh produk konsumen.

Riset sumber menunjukkan hasil AI sangat kontekstual (Peng 2023 dan METR 2025 berlawanan pada tugas/populasi berbeda; DORA 2025 observasional). Paparan pekerjaan bukan kehilangan pekerjaan (ILO 2025/ASEAN 2026). Karena itu tidak mengadopsi angka 10x, penghematan 90% atau kesimpulan PHK dari video sebagai target. Kartu bukti spesifik di bawah memakai standar lintas-portofolio internal tanpa menduplikasi catatan sensitif.

## Template reuse exercise

**English summary:** Compare matched template initialization slices for toko, berita and landing using clean disposable workspaces. This is reference-template research only; no shared production backend or consumer integration.

| Profile | Synthetic exercise | Required evidence |
|---|---|---|
| toko | Initialize separate product identity with commerce+news fixture | profile config, contract, template-init, build, E2E |
| berita | Initialize news site with synthetic content | no unexpected commerce requirement, build, E2E |
| landing | Initialize landing with synthetic copy | static pages, profile behavior, E2E |

Use clean checkout at exact base SHA and agreed test harness; record bun run template:init inputs without secrets, elapsed time, human effort, rework and outputs for each selected profile. Compare repeated initialization only according to documented idempotency expectations; do not assume repeat is supported. Run required local-ci contexts on exact PR head via trusted CI only when approved (ADR-0021, no GitHub Actions). Check docs/status.md; do not claim unsupported profile capabilities. Never modify embedded apps/cms or upstream migrations as part of this study. Upstream foundation gaps go through awcms module admission. Consumer owns DB, domains, data, deployment, UAT and product-specific backend. All profiles NOT RUN; no real consumer data/token. Accept only if all applicable gates pass, no scope/ownership breach, reproducible evidence attached.

## Protokol bukti (usulan, bukan gate baru)

Catat run_id, task class, AC, base/head SHA, fixture/contract version, provider/model/version dan effort (bila tersedia), waktu aktif manusia (planning/review/rework), waktu elapsed, CI/queue, biaya model estimasi dan billed aktual secara terpisah, retry/failure, hasil review serta evidence link. Jangan simpan prompt mentah, token rahasia, PII, isi pelanggan atau atribut penilaian individu. Unknown bukan nol; bedakan NOT RUN, FAIL, PASS, SKIPPED. 

Cost per accepted slice = total biaya yang sebanding dari seluruh percobaan (termasuk gagal, retry dan review) / jumlah slice yang diterima. Hitung hanya jika denominator > 0 dan cakupan diketahui. Laporkan estimasi dan aktual pada dua basis terpisah; rekonsiliasi dan FX bertanggal bila ada. Jangan hitung ulang komponen biaya yang sudah tercakup. Gunakan task cycle time; istilah deployment lead time hanya untuk deployment nyata.

Cocokkan kompleksitas, AC dan fixture pada baseline/candidate; tetapkan window, model, sampling, budget, kriteria penerimaan dan batas percobaan sebelum pilot disetujui. Review independen sebisa mungkin buta terhadap metode; catat selection bias dan learning effects. Keamanan, isolasi, kontrak dan gate wajib adalah hard reject, bukan skor yang dapat dikompensasi kecepatan. Hentikan jika ada risiko tinggi/insiden; tidak ada testing produksi. Baseline dua bulan atau unknown; belum ada target persentase atau penghematan. Jangan menciptakan eksperimen paralel jika pilot yang ada sudah mencakupnya.

Trace Goal -> AC -> Threat/control -> Contract/Data/Auth -> Issue -> Evidence -> Review -> Decision. ISO/IEC 27001, 27002, 27005, 27034, 27701 dan 42001 serta NIST SSDF/AI RMF dipakai sebagai referensi kontrol, bukan klaim sertifikasi. Minimasi data, access control, retensi dan review manusia mengikuti UU PDP/PP 71 dan kebijakan repo. Tidak mengubah governance, release atau status readiness.

## Acceptance criteria

Kartu tiga profil memuat command, SHA, hasil local-ci dan unknown bila tidak dijalankan; tidak ada consumer data atau perubahan upstream.

Current evidence: source/repository inspection only; pilot NOT RUN, no measured savings, CI/review pending. Adoption, gate changes and production require separate approval. Rollback for this docs-only proposal is revert of its commit if merged in future; no migration or production impact.

## References (checked 2026-12-26)

- Peng et al. (2023), controlled HTTP-server task: https://arxiv.org/abs/2302.06590
- METR (2025), experienced open-source developers: https://arxiv.org/abs/2507.09089 ; 2026 methodological update: https://metr.org/blog/2026-02-24-uplift-update/
- DORA (2025), AI as organizational amplifier: https://dora.dev/research/2025/dora-report/
- ILO (2025), occupational exposure: https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure
- ILO (2026), ASEAN exposure brief: https://www.ilo.org/sites/default/files/2026-07/ILO%20Brief%20ASEAN%20AI%20v11%20clean.pdf
- NIST SSDF: https://csrc.nist.gov/projects/ssdf ; AI RMF GenAI profile: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- ISO/IEC 42001:2023: https://www.iso.org/standard/42001 ; UU 27/2022: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; PP 71/2019: https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019

## Changelog

- v0.1.0 (2026-12-26): initial research draft, no runtime change.
