/**
 * The two dumps that `stage-sources.ts` stages: the SHAPE of the vendored files
 * with made-up figures for four regions. They are text here, not `.sql` files,
 * because `bun run data-files:check` refuses SQL files that insert rows.
 */
export const POPULATION_DUMP = `/*
================================================================================
filename : db/wilayah_penduduk.sql (TEST FIXTURE, awcms-one ADR-0053)
purpose  : a four-region copy of the vendored file's SHAPE, with made-up figures
note     : Data jumlah penduduk dan kode wilayah sesuai Kepmendagri
           No 300.2.2-2138 Tahun 2025
================================================================================*/
--
-- Table structure for table penduduk
--

DROP TABLE IF EXISTS wilayah_penduduk;
CREATE TABLE IF NOT EXISTS wilayah_penduduk (
    kode varchar(13) NOT NULL,
    nama varchar(100) NOT NULL,
    pria integer NOT NULL,
    wanita integer NOT NULL,
    total integer NOT NULL,
    PRIMARY KEY (kode)
);
CREATE INDEX penduduk_nama_idx ON wilayah_penduduk(nama);
--
-- Dumping data for table penduduk
--

--
INSERT INTO wilayah_penduduk(kode, nama, pria, wanita, total)
VALUES
('0','INDONESIA','520','480','1000'),
('62','Provinsi Uji','520','480','1000'),
('62.01','Kabupaten Uji Satu','160','140','300'),
('62.10','Kab Uji Sepuluh','100','100','200'),
('62.71','Kota Uji Dua','260','240','500');
`;

export const AREA_DUMP = `/*
================================================================================
filename  : db/wilayah.sql (TEST FIXTURE, awcms-one ADR-0053)
purpose   : a four-region copy of the vendored file's SHAPE, with made-up figures
note      : Data Kode Wilayah sesuai Kepmendagri No 300.2.2-2138 Tahun 2025
            Data Luas Wilaah berdasar dari Badan Informasi Geospasial berdasarkan
            Surat Deputi Bidang Informasi Geospasial Dasar
            Nomor B-16.10/DIGD-BIG/IGD.04.04/12/2024, Tanggal 16 Desember 2024,
            Hal Penghitungan Luas Wilayah di Seluruh Indonesia
================================================================================*/
--
-- Table structure for table wilayah_luas
--
DROP TABLE IF EXISTS wilayah_luas;
CREATE TABLE wilayah_luas (
 kode varchar(13) NOT NULL,
 nama varchar(100) DEFAULT NULL,
 luas double NOT NULL,
 PRIMARY KEY (kode)
);
CREATE INDEX luas_nama_idx ON wilayah_luas(nama);
--
-- Dumping data for table wilayah_luas
--

INSERT INTO wilayah_luas(kode,nama,luas)
VALUES
('62.0','Provinsi Uji',153.564),
('62.01','Kabupaten Uji Satu',100.5);
INSERT INTO wilayah_luas(kode,nama,luas)
VALUES
('62.1','Kabupaten Uji Sepuluh',40.064),
('62.71','Kota Uji Dua',13.0);
`;
