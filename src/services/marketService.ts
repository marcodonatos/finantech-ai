
export type IndicatorId = "selic" | "ipca" | "cdi" | "dolar";

export interface MarketIndicator {
  id: IndicatorId;
  name: string;
  value: number;
  date: string;
  unit: string;
  source: string;
}

interface BcbResponse {
  data: string;
  valor: string;
}

const SERIES = [
  {
    id: "selic",
    name: "Meta Selic",
    code: 432,
    unit: "% ao ano",
  },
  {
    id: "ipca",
    name: "IPCA",
    code: 13522,
    unit: "% acumulado em 12 meses",
  },
  {
    id: "cdi",
    name: "CDI",
    code: 4389,
    unit: "% ao ano",
  },
  {
    id: "dolar",
    name: "Dólar comercial",
    code: 1,
    unit: "R$ por US$ 1",
  },
] as const;

function parseBcbDate(date: string): Date {
  const [day, month, year] = date.split("/").map(Number);

  return new Date(year, month - 1, day);
}

async function fetchIndicator(
  config: (typeof SERIES)[number]
): Promise<MarketIndicator> {
  
  // Evita exibir registros com referência futura.
  
  const today = new Date();

  const endDate = [
    String(today.getDate()).padStart(2, "0"),
    String(today.getMonth() + 1).padStart(2, "0"),
    today.getFullYear(),
  ].join("/");

  const startDate = "01/01/2025";

  const params = new URLSearchParams({
    formato: "json",
    dataInicial: startDate,
    dataFinal: endDate,
  });

  const url =
    `/api/bcb/dados/serie/bcdata.sgs.${config.code}/dados` +
    `?${params.toString()}`;

      const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Erro ao consultar ${config.name}`);
  }

  const data: BcbResponse[] = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Resposta inválida do Banco Central");
  }


  const valid = data
    .filter((item) => {
      const date = parseBcbDate(item.data);
      const value = Number(item.valor.replace(",", "."));

      return (
        !Number.isNaN(date.getTime()) &&
        date <= today &&
        Number.isFinite(value)
      );
    })
    .sort(
      (a, b) =>
        parseBcbDate(b.data).getTime() -
        parseBcbDate(a.data).getTime()
    );

  if (valid.length === 0) {
    throw new Error(`Sem dados válidos para ${config.name}`);
  }

  const latest = valid[0];

  return {
    id: config.id,
    name: config.name,
    value: Number(latest.valor.replace(",", ".")),
    date: latest.data,
    unit: config.unit,
    source: `Banco Central do Brasil — SGS ${config.code}`,
  };
}

export async function getMarketIndicators(): Promise<{
  indicators: MarketIndicator[];
  errors: string[];
}> {
  const results = await Promise.allSettled(
    SERIES.map((config) => fetchIndicator(config))
  );

  const indicators: MarketIndicator[] = [];
  const errors: string[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
  indicators.push(result.value);
} else {
  console.error(
  `[Mercado] Erro ao consultar ${SERIES[index].name}.`,
  {
    name:
      result.reason instanceof Error
        ? result.reason.name
        : "UnknownError",
  }
);

  errors.push(SERIES[index].name);
}
  });

  return { indicators, errors };
}


export interface MarketHistoryPoint {
  date: string;
  value: number;
}

export async function getMarketHistory(
  indicatorId: IndicatorId,
  months: number = 6
): Promise<MarketHistoryPoint[]> {
  const config = SERIES.find(
    (item) => item.id === indicatorId
  );

  if (!config) {
    throw new Error("Indicador inválido");
  }

  if (![3, 6, 12].includes(months)) {
    throw new Error("Período inválido");
  }

  const today = new Date();

  const start = new Date(
    today.getFullYear(),
    today.getMonth() - months,
    today.getDate()
  );

  const formatDate = (date: Date) =>
    [
      String(date.getDate()).padStart(2, "0"),
      String(date.getMonth() + 1).padStart(2, "0"),
      date.getFullYear(),
    ].join("/");

  const params = new URLSearchParams({
    formato: "json",
    dataInicial: formatDate(start),
    dataFinal: formatDate(today),
  });

  const url =
    `/api/bcb/dados/serie/bcdata.sgs.${config.code}/dados` +
    `?${params.toString()}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar o histórico de ${config.name}`
    );
  }

  const data: BcbResponse[] = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Resposta inválida do Banco Central");
  }

  return data
    .map((item) => ({
      date: item.data,
      value: Number(item.valor.replace(",", ".")),
    }))
    .filter((item) => {
      const date = parseBcbDate(item.date);

      return (
        Number.isFinite(item.value) &&
        !Number.isNaN(date.getTime()) &&
        date >= start &&
        date <= today
      );
    })
    .sort(
      (a, b) =>
        parseBcbDate(a.date).getTime() -
        parseBcbDate(b.date).getTime()
    );
}
