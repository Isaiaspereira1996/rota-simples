export async function processSpreadsheet(rawRows, setProgress) {
  // Simula processamento com progresso
  const total = rawRows.length;
  const consolidated = [];
  const conflicts = [];

  // Simula agrupamento por destino
  const grouped = {};

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const key = row['Destination Address'] || row['Bairro'] || 'unknown';

    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(row);

    // Simula progresso
    if (setProgress) {
      setProgress(Math.round((i / total) * 100));
    }
  }

  // Processa grupos
  for (const [key, rows] of Object.entries(grouped)) {
    if (rows.length === 1) {
      consolidated.push({
        ...rows[0],
        'Pacotes na Parada': rows[0]['Sequence'] || '',
        _confidence: 'high',
        _groupKey: key,
        _sourceRows: rows,
      });
    } else {
      const hasComplementDiff = rows.some((r) => r['Address Line 2']) && 
                                rows.some((r) => !r['Address Line 2']);

      const confidence = hasComplementDiff ? 'medium' : 'high';

      conflicts.push({
        'Destination Address': rows[0]['Destination Address'],
        'Bairro': rows[0]['Bairro'],
        'City': rows[0]['City'],
        'Zipcode/Postal code': rows[0]['Zipcode/Postal code'],
        'Address Line 2': rows.map((r) => r['Address Line 2']).filter(Boolean).join(' / '),
        'Pacotes na Parada': rows.map((r) => r['Sequence']).join(', '),
        _confidence: confidence,
        _groupKey: key,
        _sourceRows: rows,
        _reason: hasComplementDiff 
          ? 'Complementos diferentes para mesmo destino' 
          : 'Multiples sequencias para mesmo endereço',
        _approved: false,
        _rejected: false,
      });
    }
  }

  return {
    consolidated,
    conflicts,
  };
}
