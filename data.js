// Satuan meter. x: kiri ke kanan muka bangunan. z: negatif = di dalam, positif = halaman depan.
export const B={w:10,d:7,h:5.5};            // bangunan
export const T={x:-.4,z:-7.4,w:5.4,d:5.4};  // dasar menara
export const ITEMS=[
 // dalam
 {t:'etalase',x:4.15,z:-.6,w:2.65,d:.4,n:'Etalase'},
 {t:'rak',x:.25,z:-.6,w:3.6,d:.4,n:'Beras dan barang besar'},
 {t:'kasir',x:8.4,z:-2,w:.55,d:1.5,n:'Kasir'},
 {t:'rak',x:5.05,z:-5,w:.4,d:2.8,n:'Kebutuhan harian',v:1},
 {t:'gondola',x:6.65,z:-5,w:.9,d:2.4,n:'Camilan & sembako',v:1},
 {t:'rak',x:9.4,z:-5.9,w:.4,d:3.5,n:'Perlengkapan ibadah',v:1},
 {t:'chiller',x:5.1,z:-6.8,w:1.8,d:.65,n:'Minuman dingin'},
 {t:'rak',x:8.3,z:-6.8,w:1.5,d:.4,n:'Oleh-oleh'},
 // luar
 {t:'bangku',x:4.35,z:3.1,w:2.4,d:.44},
 {t:'meja',x:.9,z:2.45,k:3},{t:'meja',x:3.0,z:4.1,k:3},
 {t:'meja',x:10.5,z:3.2,p:1,k:2}
];
