import { Grid, sourceInfo } from "./analytics";
export async function download(
  format: "xlsx" | "pdf",
  title: string,
  grids: Grid[],
  stamp: string,
) {
  const filename = "SAKA-" + title.replace(/[^a-zA-Z0-9]+/g, "-");
  const notes = [
    "Checked " + stamp,
    "Missing values are blank or shown as a dash. Rice means palay.",
    "Rainfall is a CHIRPS estimate. Yield = tonnes / hectares.",
    "Dry palay: other variety at 14% moisture. White and yellow corn: mature grain.",
    "Corn survey changed in 2024. Regional boundaries changed in 2025 and 2026.",
    "Current-year harvest figures may be preliminary. Estimates are not observations.",
    "If included, forecast ranges use the 90th percentile of historical absolute errors.",
  ];
  const sources: Grid = {
    name: "References",
    cols: ["Measure", "Publisher", "Link"],
    rows: sourceInfo,
  };
  if (format === "xlsx") {
    const { Workbook } = await import("exceljs");
    const book = new Workbook();
    for (const g of [...grids, sources]) {
      const s = book.addWorksheet(g.name.slice(0, 31), {
        views: [{ state: "frozen", ySplit: 4 }],
      });
      s.mergeCells(1, 1, 1, g.cols.length);
      s.getCell("A1").value = "SAKA   /   " + title;
      s.mergeCells(2, 1, 2, g.cols.length);
      s.getCell("A2").value = g.name + "   ·   Checked " + stamp;
      s.addRow([]);
      s.addRow(g.cols);
      s.addRows(g.rows);
      s.columns.forEach((c, i) => {
        c.width =
          g === sources
            ? [25, 38, 100][i]
            : Math.max(i ? 17 : 26, g.cols[i].length + 4);
      });
      for (const i of [1, 4]) {
        const row = s.getRow(i);
        row.height = 24;
        row.eachCell((cell) => {
          cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: i === 1 ? "FF113D30" : "FF187550" },
          };
          cell.alignment = { vertical: "middle" };
        });
      }
      s.autoFilter = { from: "A4", to: { row: 4, column: g.cols.length } };
      if (g === sources) {
        s.addRow([]);
        for (const line of notes) {
          const row = s.addRow([line]);
          s.mergeCells(row.number, 1, row.number, 3);
        }
      }
    }
    const url = URL.createObjectURL(
      new Blob([(await book.xlsx.writeBuffer()) as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename + ".xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } else {
    const [{ jsPDF }, { autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4",
    });
    doc.setProperties({ title: "SAKA | " + title });
    [...grids, sources].forEach((g, i) => {
      if (i) doc.addPage();
      doc
        .setFontSize(18)
        .setTextColor("#123b2d")
        .text("SAKA   /   " + title.replaceAll("·", "-"), 36, 35);
      doc.setFontSize(12).text(g.name, 36, 57);
      if (g === sources) doc.setFontSize(10).text(notes, 36, 78);
      autoTable(doc, {
        startY: g === sources ? 180 : 72,
        head: [g.cols],
        body: g.rows.map((row) => row.map((v) => v ?? "-")),
        styles: { fontSize: 9, cellPadding: 5 },
        headStyles: { fillColor: "#146349" },
        margin: { left: 36, right: 36, bottom: 40 },
        didDrawPage: () => {
          doc
            .setFontSize(9)
            .setTextColor("#426456")
            .text(
              "SAKA    /    " +
                g.name +
                "    /    Checked " +
                stamp +
                "    /    Page " +
                doc.getNumberOfPages(),
              36,
              575,
            );
        },
      });
    });
    doc.save(filename + ".pdf");
  }
}
