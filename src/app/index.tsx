import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  suffix?: string;
  helper?: string;
};

type CalculationResult = {
  filamentCost: number;
  machineCost: number;
  energyCost: number;
  laborCost: number;
  packagingCost: number;
  subtotal: number;
  withRisk: number;
  finalPrice: number;
  roundedSuggestion: number;
  storeFee: number;
};

type ResultRowProps = {
  label: string;
  value: number;
};

const STORAGE_KEY = "preco_impressao_3d_settings";

const parseNumber = (value: string): number => {
  const normalized = String(value).replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
};

const money = (value: number): string =>
  new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(value);

function Field({ label, value, onChangeText, suffix, helper }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          style={styles.input}
          placeholder="0"
        />

        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>

      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

function ResultRow({ label, value }: ResultRowProps) {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={styles.resultValue}>{money(value)}</Text>
    </View>
  );
}

export default function Index() {
  const [grams, setGrams] = useState("63");
  const [printHours, setPrintHours] = useState("3");
  const [printMinutes, setPrintMinutes] = useState("30");
  const [workMinutes, setWorkMinutes] = useState("15");
  const [packaging, setPackaging] = useState("1");

  const [filamentKgPrice, setFilamentKgPrice] = useState("12");
  const [machineHourlyCost, setMachineHourlyCost] = useState("1");
  const [energyHourlyCost, setEnergyHourlyCost] = useState("0.05");
  const [workHourlyRate, setWorkHourlyRate] = useState("6");

  const [riskPercent, setRiskPercent] = useState("20");
  const [profitPercent, setProfitPercent] = useState("100");
  const [storeTaxPercent, setStoreTaxPercent] = useState("15");

  const [result, setResult] = useState<CalculationResult | null>(null);

  useEffect(() => {
    const loadSavedValues = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (!saved) {
          return;
        }

        const values = JSON.parse(saved);

        setGrams(values.grams ?? "63");
        setPrintHours(values.printHours ?? "3");
        setPrintMinutes(values.printMinutes ?? "30");
        setWorkMinutes(values.workMinutes ?? "15");
        setPackaging(values.packaging ?? "1");

        setFilamentKgPrice(values.filamentKgPrice ?? "12");
        setMachineHourlyCost(values.machineHourlyCost ?? "1");
        setEnergyHourlyCost(values.energyHourlyCost ?? "0.05");
        setWorkHourlyRate(values.workHourlyRate ?? "6");

        setRiskPercent(values.riskPercent ?? "20");
        setProfitPercent(values.profitPercent ?? "100");
        setStoreTaxPercent(values.storeTaxPercent ?? "15");
      } catch (error) {
        console.log("Erro ao carregar valores guardados:", error);
      }
    };

    loadSavedValues();
  }, []);

  useEffect(() => {
    const saveValues = async () => {
      try {
        const values = {
          grams,
          printHours,
          workMinutes,
          packaging,
          filamentKgPrice,
          machineHourlyCost,
          energyHourlyCost,
          workHourlyRate,
          riskPercent,
          profitPercent,
          printMinutes,
          storeTaxPercent,
        };

        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(values));
      } catch (error) {
        console.log("Erro ao guardar valores:", error);
      }
    };

    saveValues();
  }, [
    grams,
    printHours,
    workMinutes,
    packaging,
    filamentKgPrice,
    machineHourlyCost,
    energyHourlyCost,
    workHourlyRate,
    riskPercent,
    profitPercent,
    printMinutes,
    storeTaxPercent,
  ]);

  const calculatePrice = (): CalculationResult => {
    const g = parseNumber(grams);
    const hoursOnly = parseNumber(printHours);
    const minutesOnly = parseNumber(printMinutes);
    const hours = hoursOnly + minutesOnly / 60;
    const manualMinutes = parseNumber(workMinutes);
    const pack = parseNumber(packaging);

    const filamentPriceKg = parseNumber(filamentKgPrice);
    const machineRate = parseNumber(machineHourlyCost);
    const energyRate = parseNumber(energyHourlyCost);
    const workRate = parseNumber(workHourlyRate);

    const risk = parseNumber(riskPercent) / 100;
    const profit = parseNumber(profitPercent) / 100;
    const storeTax = parseNumber(storeTaxPercent) / 100;

    const filamentCost = g * (filamentPriceKg / 1000);
    const machineCost = hours * machineRate;
    const energyCost = hours * energyRate;
    const laborCost = (manualMinutes / 60) * workRate;
    const subtotal = filamentCost + machineCost + energyCost + laborCost + pack;
    const withRisk = subtotal * (1 + risk);
    const withProfit = withRisk * (1 + profit);

    const storeFee = withProfit * storeTax;
    const finalPrice = withProfit + storeFee;
    const roundedSuggestion = Math.ceil(finalPrice * 2) / 2;

    return {
      filamentCost,
      machineCost,
      energyCost,
      laborCost,
      packagingCost: pack,
      subtotal,
      withRisk,
      finalPrice,
      roundedSuggestion,
      storeFee,
    };
  };

  const handleCalculate = () => {
    const nextResult = calculatePrice();
    setResult(nextResult);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Calculadora de Impressão 3D</Text>
        <Text style={styles.subtitle}>Bambu Lab A1 — preços em euros</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Dados da peça</Text>

          <Field
            label="Filamento usado"
            value={grams}
            onChangeText={setGrams}
            suffix="g"
          />

          <View style={styles.field}>
            <Text style={styles.label}>Tempo de impressão</Text>

            <View style={styles.timeRow}>
              <View style={styles.timeInputBox}>
                <TextInput
                  value={printHours}
                  onChangeText={setPrintHours}
                  keyboardType="number-pad"
                  style={styles.input}
                  placeholder="0"
                />
                <Text style={styles.suffix}>h</Text>
              </View>

              <View style={styles.timeInputBox}>
                <TextInput
                  value={printMinutes}
                  onChangeText={setPrintMinutes}
                  keyboardType="number-pad"
                  style={styles.input}
                  placeholder="0"
                />
                <Text style={styles.suffix}>min</Text>
              </View>
            </View>

            <Text style={styles.helper}>Exemplo: 3 horas e 12 minutos</Text>
          </View>

          <Field
            label="Tempo de trabalho manual"
            value={workMinutes}
            onChangeText={setWorkMinutes}
            suffix="min"
          />

          <Field
            label="Embalagem"
            value={packaging}
            onChangeText={setPackaging}
            suffix="€"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Custos base</Text>

          <Field
            label="Preço do filamento"
            value={filamentKgPrice}
            onChangeText={setFilamentKgPrice}
            suffix="€/kg"
          />

          <Field
            label="Máquina / manutenção"
            value={machineHourlyCost}
            onChangeText={setMachineHourlyCost}
            suffix="€/h"
          />

          <Field
            label="Energia elétrica"
            value={energyHourlyCost}
            onChangeText={setEnergyHourlyCost}
            suffix="€/h"
          />

          <Field
            label="Hora de trabalho"
            value={workHourlyRate}
            onChangeText={setWorkHourlyRate}
            suffix="€/h"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Margens</Text>

          <Field
            label="Risco de falha"
            value={riskPercent}
            onChangeText={setRiskPercent}
            suffix="%"
          />

          <Field
            label="Lucro"
            value={profitPercent}
            onChangeText={setProfitPercent}
            suffix="%"
            helper="100% de lucro = multiplica por 2 | 150% = multiplica por 2.5"
          />
          <Field
            label="Taxa da Loja"
            value={storeTaxPercent}
            onChangeText={setStoreTaxPercent}
            suffix="%"
            helper="Exemplo: Amazon Handmade = 15%"
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.calculateButton,
            pressed && styles.calculateButtonPressed,
          ]}
          onPress={handleCalculate}
        >
          <Text style={styles.calculateButtonText}>Calcular preço</Text>
        </Pressable>

        {!result ? (
          <View style={styles.emptyResultCard}>
            <Text style={styles.emptyResultTitle}>Resultado oculto</Text>
            <Text style={styles.emptyResultText}>
              Toque em “Calcular preço” para mostrar o valor final.
            </Text>
          </View>
        ) : (
          <View style={styles.resultCard}>
            <Text style={styles.sectionTitle}>Resultado</Text>

            <ResultRow label="Filamento" value={result.filamentCost} />
            <ResultRow
              label="Máquina / manutenção"
              value={result.machineCost}
            />
            <ResultRow label="Energia" value={result.energyCost} />
            <ResultRow label="Mão de obra" value={result.laborCost} />
            <ResultRow label="Embalagem" value={result.packagingCost} />

            <View style={styles.divider} />

            <ResultRow label="Subtotal" value={result.subtotal} />
            <ResultRow label="Taxa da Loja" value={result.storeFee} />
            <ResultRow label="Com risco" value={result.withRisk} />

            <View style={styles.finalBox}>
              <Text style={styles.finalLabel}>Preço final</Text>
              <Text style={styles.finalPrice}>{money(result.finalPrice)}</Text>
            </View>

            <Text style={styles.roundedText}>
              Sugestão para cobrar: {money(result.roundedSuggestion)}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f6f8",
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    marginTop: 12,
  },
  subtitle: {
    fontSize: 15,
    color: "#6b7280",
    marginTop: 6,
    marginBottom: 18,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  resultCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#d1fae5",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  emptyResultCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyResultTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 6,
  },
  emptyResultText: {
    fontSize: 14,
    color: "#4b5563",
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    height: 46,
    fontSize: 17,
    color: "#111827",
  },
  suffix: {
    fontSize: 15,
    fontWeight: "700",
    color: "#6b7280",
    marginLeft: 8,
  },
  helper: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
  calculateButton: {
    backgroundColor: "#16a34a",
    borderRadius: 16,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  calculateButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  calculateButtonText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "900",
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 7,
  },
  resultLabel: {
    fontSize: 15,
    color: "#374151",
  },
  resultValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  divider: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginVertical: 10,
  },
  finalBox: {
    backgroundColor: "#ecfdf5",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    alignItems: "center",
  },
  finalLabel: {
    fontSize: 14,
    color: "#047857",
    fontWeight: "700",
    marginBottom: 4,
  },
  finalPrice: {
    fontSize: 34,
    fontWeight: "900",
    color: "#065f46",
  },
  roundedText: {
    textAlign: "center",
    marginTop: 12,
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  timeRow: {
    flexDirection: "row",
    gap: 10,
  },

  timeInputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
});
