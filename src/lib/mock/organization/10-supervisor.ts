/**
 * DUA JABATAN "SUPERVISOR" bernama sama di bidang berbeda — contoh kenapa keterangan jabatan
 * ikut ditampilkan di mana-mana: "Supervisor (F&B)" dan "Supervisor (Operasional)".
 *
 * Sengaja ditaruh di file TERAKHIR, supaya kode jabatan (JAB-xxx) dan nomor karyawan contoh
 * di lampiran 01 … 09 tidak bergeser.
 */
import { DIVISION_IDS } from "./divisions";
import { position } from "./helpers";

export const supervisorPositions = [
  position(DIVISION_IDS.foodBeverage, { id: "supervisor-fnb", title: "Supervisor", brm: 4, parents: ["am-food-beverage"], description: "F&B" }),
  position(DIVISION_IDS.operasional, { id: "supervisor-operasional", title: "Supervisor", brm: 4, parents: ["am-operasional-wilayah-1"], description: "Operasional" }),
];
