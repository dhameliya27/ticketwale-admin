export function downloadCsv(
  filename: string,
  rows: (string | number | null)[][],
) {
  const lines = rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "");
          const safe =
            typeof cell === "string" &&
            /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value)
              ? "'" + value
              : value;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([lines], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
