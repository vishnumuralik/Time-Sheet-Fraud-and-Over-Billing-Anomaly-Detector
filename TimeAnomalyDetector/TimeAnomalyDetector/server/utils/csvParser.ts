import { z } from "zod";

export function parseCSV<T>(
  csvContent: string,
  schema: z.ZodType<T>
): { data: T[]; errors: string[] } {
  const lines = csvContent.trim().split("\n");
  if (lines.length === 0) {
    return { data: [], errors: ["Empty CSV file"] };
  }

  const headers = lines[0].split(",").map(h => h.trim());
  const data: T[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map(v => v.trim());
    
    if (values.length !== headers.length) {
      errors.push(`Row ${i + 1}: Column count mismatch`);
      continue;
    }

    const row: any = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j];
    }

    try {
      const validatedRow = schema.parse(row);
      data.push(validatedRow);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map(e => `${e.path.join(".")}: ${e.message}`);
        errors.push(`Row ${i + 1}: ${fieldErrors.join(", ")}`);
      } else {
        errors.push(`Row ${i + 1}: Validation error`);
      }
    }
  }

  return { data, errors };
}

export function convertToInsertFormat<T, U>(
  csvData: T[],
  converter: (item: T) => U
): U[] {
  return csvData.map(converter);
}
