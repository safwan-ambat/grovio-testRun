import { FileSpreadsheet } from "lucide-react";

const ExportToSheetButton: React.FC<{ tableContent: string }> = ({ tableContent }) => {
  const handleExport = () => {
    const lines = tableContent.split('\n');

    if (lines.length < 2) return;

    // Extract header (remove **bold** formatting)
    const headerLine = lines[0];
    const dataLines = lines.slice(2); // Skip alignment row

    const headerCells = headerLine
      .split('|')
      .map(cell => cell.trim().replace(/\*\*/g, '')) // remove bold
      .filter(cell => cell !== '');

    const csvLines = [headerCells.join(',')];

    dataLines.forEach(line => {
      const cells = line
        .split('|')
        .map(cell => cell.trim())
        .filter(cell => cell !== '');

      if (cells.length > 0) {
        csvLines.push(cells.join(','));
      }
    });

    const csvContent = csvLines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'table_data.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button
      onClick={handleExport}
      className="mt-2 text-sm text-blue-400 hover:text-blue-300 transition-colors duration-200 flex items-center space-x-2"
    >
      <FileSpreadsheet className="w-4 h-4" />
      <span>Export to Sheet</span>
    </button>
  );
};

export default ExportToSheetButton;
