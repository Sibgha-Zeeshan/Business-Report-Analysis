"use client"

import type React from "react"
import { useState, useMemo, useCallback } from "react"
import {
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts"
import {
  TrendingUp,
  AlertTriangle,
  DollarSign,
  ShoppingCart,
  Target,
  Package,
  Upload,
  FileSpreadsheet,
  Zap,
  Eye,
  BarChart3,
  Layers,
  Info,
} from "lucide-react"

// TypeScript interfaces
interface SKUData {
  sku: string
  sessions: number
  sessionsB2B: number
  sessionPercentage: number
  sessionPercentageB2B: number
  pageViews: number
  pageViewsB2B: number
  buyBoxPercentage: number
  buyBoxPercentageB2B: number
  unitsOrdered: number
  unitsOrderedB2B: number
  unitSessionPercentage: number
  unitSessionPercentageB2B: number
  orderedProductSales: number
  orderedProductSalesB2B: number
  totalOrderItems: number
  revenuePerSession: number
  dailyVelocity: number
  velocity: number
  salesClass: string
  trafficLevel: string
  conversionClass: string
  tier: string
  callToAction: string
  conversionGap: number
}

// Data validation and parsing utilities
interface ParseResult {
  value: number
  warnings: string[]
}

const parseNum = (val: unknown, fieldName: string, allowNegative = false, maxValue?: number): ParseResult => {
  const warnings: string[] = []
  
  if (typeof val === "number") {
    let num = val
    if (!allowNegative && num < 0) {
      warnings.push(`${fieldName}: Negative value ${num} set to 0`)
      num = 0
    }
    if (maxValue !== undefined && num > maxValue) {
      warnings.push(`${fieldName}: Value ${num} exceeds max ${maxValue}, capped`)
      num = maxValue
    }
    return { value: isNaN(num) ? 0 : num, warnings }
  }
  
  const str = String(val).trim()
  if (!str || str === "-" || str === "N/A" || str === "NA" || str === "") {
    return { value: 0, warnings: str ? [] : [`${fieldName}: Empty value set to 0`] }
  }
  
  // Remove currency symbols, commas, percentage signs, and other non-numeric chars except decimal point and minus
  const cleaned = str.replace(/[$,\s%()]/g, "").replace(/[^0-9.-]/g, "")
  const parsed = Number.parseFloat(cleaned)
  
  if (isNaN(parsed)) {
    warnings.push(`${fieldName}: Could not parse "${str}", set to 0`)
    return { value: 0, warnings }
  }
  
  let num = parsed
  if (!allowNegative && num < 0) {
    warnings.push(`${fieldName}: Negative value ${num} set to 0`)
    num = 0
  }
  if (maxValue !== undefined && num > maxValue) {
    warnings.push(`${fieldName}: Value ${num} exceeds max ${maxValue}, capped`)
    num = maxValue
  }
  
  return { value: num, warnings }
}

// Data mapper with validation
const mapRowToSKUData = (row: Record<string, unknown>, rowIndex: number): { data: SKUData; warnings: string[] } => {
  const warnings: string[] = []
  
  const sku = String(row["sku"] || row["SKU"] || "").trim()
  if (!sku) {
    warnings.push(`Row ${rowIndex + 1}: Missing SKU, row skipped`)
  }
  
  const sessionsResult = parseNum(row["Sessions - Total"], "Sessions - Total")
  const sessionsB2BResult = parseNum(row["Sessions - Total - B2B"], "Sessions - Total - B2B")
  const sessionPercentageResult = parseNum(row["Session Percentage - Total"], "Session Percentage - Total", false, 100)
  const sessionPercentageB2BResult = parseNum(row["Session Percentage - Total - B2B"], "Session Percentage - Total - B2B", false, 100)
  const pageViewsResult = parseNum(row["Page Views - Total"], "Page Views - Total")
  const pageViewsB2BResult = parseNum(row["Page Views - Total - B2B"], "Page Views - Total - B2B")
  const buyBoxPercentageResult = parseNum(row["Featured Offer (Buy Box) Percentage"], "Buy Box Percentage", false, 100)
  const buyBoxPercentageB2BResult = parseNum(row["Featured Offer (Buy Box) Percentage - B2B"], "Buy Box Percentage - B2B", false, 100)
  const unitsOrderedResult = parseNum(row["Units Ordered"], "Units Ordered")
  const unitsOrderedB2BResult = parseNum(row["Units Ordered - B2B"], "Units Ordered - B2B")
  const unitSessionPercentageResult = parseNum(row["Unit Session Percentage"], "Unit Session Percentage", false, 100)
  const unitSessionPercentageB2BResult = parseNum(row["Unit Session Percentage - B2B"], "Unit Session Percentage - B2B", false, 100)
  const orderedProductSalesResult = parseNum(row["Ordered Product Sales"], "Ordered Product Sales")
  const orderedProductSalesB2BResult = parseNum(row["Ordered Product Sales - B2B"], "Ordered Product Sales - B2B")
  const totalOrderItemsResult = parseNum(row["Total Order Items"], "Total Order Items")
  const revenuePerSessionResult = parseNum(row["Revenue per Session"], "Revenue per Session")
  const dailyVelocityResult = parseNum(row["DailyVelocity"], "DailyVelocity")
  const velocityResult = parseNum(row["Velocity"], "Velocity")
  const conversionGapResult = parseNum(row["Conversion Gap"], "Conversion Gap", true) // Allow negative for gap
  
  warnings.push(
    ...sessionsResult.warnings,
    ...sessionsB2BResult.warnings,
    ...sessionPercentageResult.warnings,
    ...sessionPercentageB2BResult.warnings,
    ...pageViewsResult.warnings,
    ...pageViewsB2BResult.warnings,
    ...buyBoxPercentageResult.warnings,
    ...buyBoxPercentageB2BResult.warnings,
    ...unitsOrderedResult.warnings,
    ...unitsOrderedB2BResult.warnings,
    ...unitSessionPercentageResult.warnings,
    ...unitSessionPercentageB2BResult.warnings,
    ...orderedProductSalesResult.warnings,
    ...orderedProductSalesB2BResult.warnings,
    ...totalOrderItemsResult.warnings,
    ...revenuePerSessionResult.warnings,
    ...dailyVelocityResult.warnings,
    ...velocityResult.warnings,
    ...conversionGapResult.warnings,
  )
  
  // Cross-field validation
  if (sessionsResult.value > 0 && unitsOrderedResult.value > sessionsResult.value) {
    warnings.push(`Row ${rowIndex + 1}: Units Ordered (${unitsOrderedResult.value}) > Sessions (${sessionsResult.value}), may indicate data issue`)
  }
  
  if (sessionsB2BResult.value > sessionsResult.value && sessionsResult.value > 0) {
    warnings.push(`Row ${rowIndex + 1}: B2B Sessions (${sessionsB2BResult.value}) > Total Sessions (${sessionsResult.value})`)
  }
  
  if (orderedProductSalesB2BResult.value > orderedProductSalesResult.value && orderedProductSalesResult.value > 0) {
    warnings.push(`Row ${rowIndex + 1}: B2B Sales (${orderedProductSalesB2BResult.value}) > Total Sales (${orderedProductSalesResult.value})`)
  }
  
  const data: SKUData = {
    sku,
    sessions: sessionsResult.value,
    sessionsB2B: sessionsB2BResult.value,
    sessionPercentage: sessionPercentageResult.value,
    sessionPercentageB2B: sessionPercentageB2BResult.value,
    pageViews: pageViewsResult.value,
    pageViewsB2B: pageViewsB2BResult.value,
    buyBoxPercentage: buyBoxPercentageResult.value,
    buyBoxPercentageB2B: buyBoxPercentageB2BResult.value,
    unitsOrdered: unitsOrderedResult.value,
    unitsOrderedB2B: unitsOrderedB2BResult.value,
    unitSessionPercentage: unitSessionPercentageResult.value,
    unitSessionPercentageB2B: unitSessionPercentageB2BResult.value,
    orderedProductSales: orderedProductSalesResult.value,
    orderedProductSalesB2B: orderedProductSalesB2BResult.value,
    totalOrderItems: totalOrderItemsResult.value,
    revenuePerSession: revenuePerSessionResult.value,
    dailyVelocity: dailyVelocityResult.value,
    velocity: velocityResult.value,
    salesClass: String(row["Sales Class"] || "N/A").trim(),
    trafficLevel: String(row["Traffic Level"] || "Medium").trim(),
    conversionClass: String(row["Conversion Class"] || "Medium").trim(),
    tier: String(row["Tier"] || "Tier 1").trim(),
    callToAction: String(row["Call To Action"] || "Review").trim(),
    conversionGap: conversionGapResult.value,
  }
  
  return { data, warnings }
}

// Calculate median correctly (handles both odd and even-length arrays)
const calculateMedian = (arr: number[]): number => {
  if (arr.length === 0) return 0
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  
  if (sorted.length % 2 === 0) {
    // Even length: average of two middle values
    return (sorted[mid - 1]! + sorted[mid]!) / 2
  } else {
    // Odd length: middle value
    return sorted[mid]!
  }
}

// Generate sample data
const generateSampleData = (): SKUData[] => {
  const salesClasses = ["A", "B", "C", "D"]
  const trafficLevels = ["High", "Medium", "Low"]
  const conversionClasses = ["High", "Medium", "Low"]
  const tiers = ["Tier 1", "Tier 2", "Tier 3"]
  const callToActions = [
    "Increase Traffic",
    "Fix Conversion",
    "Optimize Pricing",
    "Maintain",
    "Consider Discontinuation",
  ]

  return Array.from({ length: 85 }, (_, i) => {
    const sessions = Math.floor(Math.random() * 10000) + 500
    const sessionsB2B = Math.floor(sessions * (Math.random() * 0.3))
    const unitsOrdered = Math.floor(Math.random() * 500) + 10
    const unitSessionPercentage = (unitsOrdered / sessions) * 100
    const revenue = Math.floor(Math.random() * 50000) + 1000

    return {
      sku: `SKU-${String(i + 1).padStart(4, "0")}`,
      sessions,
      sessionsB2B,
      sessionPercentage: Math.random() * 100,
      sessionPercentageB2B: Math.random() * 50,
      pageViews: sessions * (Math.random() * 2 + 1),
      pageViewsB2B: sessionsB2B * (Math.random() * 2 + 1),
      buyBoxPercentage: Math.random() * 100,
      buyBoxPercentageB2B: Math.random() * 100,
      unitsOrdered,
      unitsOrderedB2B: Math.floor(unitsOrdered * (Math.random() * 0.3)),
      unitSessionPercentage,
      unitSessionPercentageB2B: unitSessionPercentage * (Math.random() * 1.5),
      orderedProductSales: revenue,
      orderedProductSalesB2B: revenue * (Math.random() * 0.3),
      totalOrderItems: unitsOrdered,
      revenuePerSession: revenue / sessions,
      dailyVelocity: Math.random() * 50,
      velocity: Math.random() * 100,
      salesClass: salesClasses[Math.floor(Math.random() * salesClasses.length)],
      trafficLevel: trafficLevels[Math.floor(Math.random() * trafficLevels.length)],
      conversionClass: conversionClasses[Math.floor(Math.random() * conversionClasses.length)],
      tier: tiers[Math.floor(Math.random() * tiers.length)],
      callToAction: callToActions[Math.floor(Math.random() * callToActions.length)],
      conversionGap: Math.random() * 10 - 5,
    }
  })
}

// Required CSV columns (flexible matching)
const REQUIRED_COLUMNS = [
  { key: "sku", variations: ["sku", "SKU", "Sku"] },
  { key: "Sessions - Total", variations: ["Sessions - Total", "sessions - total", "Sessions Total", "Sessions"] },
]

const OPTIONAL_COLUMNS = [
  "Sessions - Total - B2B",
  "Session Percentage - Total",
  "Session Percentage - Total - B2B",
  "Page Views - Total",
  "Page Views - Total - B2B",
  "Featured Offer (Buy Box) Percentage",
  "Featured Offer (Buy Box) Percentage - B2B",
  "Units Ordered",
  "Units Ordered - B2B",
  "Unit Session Percentage",
  "Unit Session Percentage - B2B",
  "Ordered Product Sales",
  "Ordered Product Sales - B2B",
  "Total Order Items",
  "Revenue per Session",
  "DailyVelocity",
  "Velocity",
  "Sales Class",
  "Traffic Level",
  "Conversion Class",
  "Tier",
  "Call To Action",
  "Conversion Gap",
]

// Normalize header name (case-insensitive, strip extra spaces)
const normalizeHeader = (header: string): string => {
  return header.trim().toLowerCase().replace(/\s+/g, " ")
}

// Find matching column name in headers (case-insensitive)
const findColumnName = (headers: string[], target: string): string | null => {
  const normalizedTarget = normalizeHeader(target)
  return headers.find((h) => normalizeHeader(h) === normalizedTarget) || null
}

// File Upload Component
function FileUploader({ onDataLoaded }: { onDataLoaded: (data: SKUData[]) => void }) {
  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      const fileName = file.name.toLowerCase()
      const reader = new FileReader()

      reader.onload = (e) => {
        try {
          const text = e.target?.result as string
          if (!text || text.trim().length === 0) {
            alert("File is empty. Please upload a valid CSV file.")
            return
          }

          const lines = text.split("\n").filter((line) => line.trim())
          if (lines.length < 2) {
            alert("CSV file must have at least a header row and one data row.")
            return
          }

          const headers = lines[0]!.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((h) => h.trim().replace(/^"|"$/g, ""))
          
          // Validate required columns
          const missingColumns: string[] = []
          const headerMap: Record<string, string> = {}
          
          REQUIRED_COLUMNS.forEach(({ key, variations }) => {
            const found = variations.find((v) => findColumnName(headers, v))
            if (!found) {
              missingColumns.push(key)
            } else {
              headerMap[key] = found
            }
          })
          
          if (missingColumns.length > 0) {
            alert(`Missing required columns: ${missingColumns.join(", ")}\n\nFound columns: ${headers.slice(0, 10).join(", ")}${headers.length > 10 ? "..." : ""}`)
            return
          }
          
          // Map optional columns
          OPTIONAL_COLUMNS.forEach((col) => {
            const found = findColumnName(headers, col)
            if (found) {
              headerMap[col] = found
            }
          })

          const allWarnings: string[] = []
          const parsedData: SKUData[] = []

          lines.slice(1).forEach((line, index) => {
            const values = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((v) => v.trim().replace(/^"|"$/g, ""))
            const row: Record<string, unknown> = {}
            
            // Map headers to values
            headers.forEach((header, idx) => {
              row[header] = values[idx] || ""
            })
            
            // Map to expected column names
            const mappedRow: Record<string, unknown> = {}
            Object.entries(headerMap).forEach(([expectedKey, actualHeader]) => {
              mappedRow[expectedKey] = row[actualHeader]
            })
            
            const result = mapRowToSKUData(mappedRow, index)
            if (result.data.sku) {
              parsedData.push(result.data)
              if (result.warnings.length > 0) {
                allWarnings.push(...result.warnings)
              }
            }
          })

          if (parsedData.length === 0) {
            alert("No valid data rows found. Please check your CSV file.")
            return
          }

          // Log warnings to console for debugging
          if (allWarnings.length > 0) {
            console.warn("Data parsing warnings:", allWarnings)
          }

          onDataLoaded(parsedData)
          const warningMsg = allWarnings.length > 0 
            ? `\n\nNote: ${allWarnings.length} warning(s) found. Check browser console for details.`
            : ""
          alert(`Successfully loaded ${parsedData.length} SKU(s)!${warningMsg}`)
        } catch (error) {
          console.error("Parse Error:", error)
          alert(`Error parsing file: ${error instanceof Error ? error.message : "Unknown error"}\n\nPlease ensure it's a valid CSV with the correct columns.`)
        }
      }

      if (fileName.endsWith(".csv") || fileName.endsWith(".txt")) {
        reader.readAsText(file)
      } else {
        alert("Please upload a CSV file (.csv). For Excel files (.xlsx), save as CSV first.")
      }
    },
    [onDataLoaded],
  )

  return (
    <div className="bg-linear-to-br from-blue-50 to-indigo-50 rounded-lg shadow-lg p-8 mb-6 border-2 border-dashed border-blue-300">
      <div className="text-center">
        <Upload className="mx-auto h-12 w-12 text-blue-600 mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Upload Your Amazon Business Report</h3>
        <p className="text-sm text-gray-600 mb-4">Upload CSV file with your SKU data</p>

        <label className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 cursor-pointer transition-colors">
          <FileSpreadsheet className="mr-2" size={20} />
          Choose CSV File
          <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
        </label>

        <div className="mt-4 text-xs text-gray-500">
          <p>Your data stays in your browser - nothing is uploaded to any server</p>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-lg p-4 text-left">
        <h4 className="font-semibold text-gray-900 mb-2 text-sm">Expected CSV Columns:</h4>
        <div className="text-xs text-gray-600 space-y-1">
          <p className="font-mono">
            sku, Sessions - Total, Unit Session Percentage, Ordered Product Sales, Featured Offer (Buy Box) Percentage,
            Sales Class, Traffic Level, Conversion Class, Tier, Call To Action, Conversion Gap
          </p>
          <p className="mt-2 text-blue-600">Tip: Export from Excel as CSV (Comma delimited)</p>
        </div>
      </div>
    </div>
  )
}

// KPI Icon component
function KPIIcon({ icon: Icon, color }: { icon: React.ElementType; color: string }) {
  const colorClasses: Record<string, string> = {
    blue: "text-blue-600",
    green: "text-green-600",
    purple: "text-purple-600",
    orange: "text-orange-600",
    red: "text-red-600",
    indigo: "text-indigo-600",
  }
  return <Icon className={colorClasses[color] || "text-gray-600"} size={24} />
}
// Analysis Card component
function AnalysisCard({
  title,
  icon: Icon,
  iconColor,
  description,
  children,
}: {
  title: string
  icon: React.ElementType
  iconColor: string
  description: string
  children: React.ReactNode
}) {
  const iconColorClasses: Record<string, string> = {
    blue: "text-blue-600 bg-blue-100",
    green: "text-green-600 bg-green-100",
    orange: "text-orange-600 bg-orange-100",
    purple: "text-purple-600 bg-purple-100",
    red: "text-red-600 bg-red-100",
    indigo: "text-indigo-600 bg-indigo-100",
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className={`p-2 rounded-lg ${iconColorClasses[iconColor] || "text-gray-600 bg-gray-100"}`}>
          <Icon size={24} />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-600 mt-1">{description}</p>
        </div>
      </div>
      <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-6 rounded-r-lg">
        <div className="flex items-start gap-2">
          <Info size={16} className="text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-800">Analysis Notes</p>
            <p className="text-sm text-amber-700 mt-1">[Add your insights and observations here]</p>
          </div>
        </div>
      </div>
      {children}
    </div>
  )
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]

export default function Dashboard() {
  const [data, setData] = useState<SKUData[]>([])
  const [activeTab, setActiveTab] = useState<"executive" | "actions" | "deepdive">("executive")
  const [selectedTier, setSelectedTier] = useState<string>("All")

  // Calculate KPIs
  const kpis = useMemo(() => {
    if (data.length === 0)
      return { totalRevenue: 0, totalSessions: 0, avgConversion: 0, avgBuyBox: 0, b2bRevenue: 0, totalUnits: 0 }
    const filteredData = selectedTier === "All" ? data : data.filter((d) => d.tier === selectedTier)
    if (filteredData.length === 0)
      return { totalRevenue: 0, totalSessions: 0, avgConversion: 0, avgBuyBox: 0, b2bRevenue: 0, totalUnits: 0 }

    return {
      totalRevenue: filteredData.reduce((sum, d) => sum + d.orderedProductSales, 0),
      totalSessions: filteredData.reduce((sum, d) => sum + d.sessions, 0),
      avgConversion: filteredData.reduce((sum, d) => sum + d.unitSessionPercentage, 0) / filteredData.length,
      avgBuyBox: filteredData.reduce((sum, d) => sum + d.buyBoxPercentage, 0) / filteredData.length,
      b2bRevenue: filteredData.reduce((sum, d) => sum + d.orderedProductSalesB2B, 0),
      totalUnits: filteredData.reduce((sum, d) => sum + d.unitsOrdered, 0),
    }
  }, [data, selectedTier])

  // Segmentation Matrix Data
  const matrixData = useMemo(() => {
    if (data.length === 0) return { chartData: [], medianSessions: 0, medianConversion: 0 }
    const filteredData = selectedTier === "All" ? data : data.filter((d) => d.tier === selectedTier)
    if (filteredData.length === 0) return { chartData: [], medianSessions: 0, medianConversion: 0 }

    const sessionsValues = filteredData.map((d) => d.sessions)
    const conversionValues = filteredData.map((d) => d.unitSessionPercentage)

    const medianSessions = calculateMedian(sessionsValues)
    const medianConversion = calculateMedian(conversionValues)

    return {
      chartData: filteredData.map((d) => {
        let quadrant = ""
        if (d.sessions >= medianSessions && d.unitSessionPercentage >= medianConversion) {
          quadrant = "Stars"
        } else if (d.sessions >= medianSessions && d.unitSessionPercentage < medianConversion) {
          quadrant = "Question Marks"
        } else if (d.sessions < medianSessions && d.unitSessionPercentage >= medianConversion) {
          quadrant = "Cash Cows"
        } else {
          quadrant = "Dogs"
        }

        return {
          name: d.sku,
          traffic: d.sessions,
          conversion: d.unitSessionPercentage,
          revenue: d.orderedProductSales,
          tier: d.tier,
          callToAction: d.callToAction,
          quadrant,
        }
      }),
      medianSessions,
      medianConversion,
    }
  }, [data, selectedTier])

  // Quadrant Summary
  const quadrantSummary = useMemo(() => {
    const summary: Record<string, { count: number; revenue: number; avgConversion: number; avgSessions: number }> = {
      Stars: { count: 0, revenue: 0, avgConversion: 0, avgSessions: 0 },
      "Question Marks": { count: 0, revenue: 0, avgConversion: 0, avgSessions: 0 },
      "Cash Cows": { count: 0, revenue: 0, avgConversion: 0, avgSessions: 0 },
      Dogs: { count: 0, revenue: 0, avgConversion: 0, avgSessions: 0 },
    }

    matrixData.chartData.forEach((d) => {
      summary[d.quadrant].count++
      summary[d.quadrant].revenue += d.revenue
      summary[d.quadrant].avgConversion += d.conversion
      summary[d.quadrant].avgSessions += d.traffic
    })

    Object.keys(summary).forEach((key) => {
      if (summary[key].count > 0) {
        summary[key].avgConversion /= summary[key].count
        summary[key].avgSessions /= summary[key].count
      }
    })

    return summary
  }, [matrixData])

  // Call to Action Summary
  const ctaData = useMemo(() => {
    const ctaCounts: Record<string, { count: number; revenue: number }> = {}
    data.forEach((d) => {
      if (!ctaCounts[d.callToAction]) {
        ctaCounts[d.callToAction] = { count: 0, revenue: 0 }
      }
      ctaCounts[d.callToAction].count++
      ctaCounts[d.callToAction].revenue += d.orderedProductSales
    })

    return Object.entries(ctaCounts).map(([action, values]) => ({
      action,
      count: values.count,
      revenue: values.revenue,
    }))
  }, [data])

  // Tier Performance
  const tierData = useMemo(() => {
    const tiers: Record<string, { revenue: number; conversion: number; buyBox: number; count: number }> = {}
    data.forEach((d) => {
      if (!tiers[d.tier]) {
        tiers[d.tier] = { revenue: 0, conversion: 0, buyBox: 0, count: 0 }
      }
      tiers[d.tier].revenue += d.orderedProductSales
      tiers[d.tier].conversion += d.unitSessionPercentage
      tiers[d.tier].buyBox += d.buyBoxPercentage
      tiers[d.tier].count++
    })

    return Object.entries(tiers).map(([tier, values]) => ({
      tier,
      revenue: values.revenue,
      avgConversion: values.conversion / values.count,
      avgBuyBox: values.buyBox / values.count,
    }))
  }, [data])

  // Sales Class Distribution
  const salesClassData = useMemo(() => {
    const classes: Record<string, number> = {}
    data.forEach((d) => {
      classes[d.salesClass] = (classes[d.salesClass] || 0) + d.orderedProductSales
    })

    return Object.entries(classes).map(([name, value]) => ({
      name: `Class ${name}`,
      value,
    }))
  }, [data])

  // Top Underperformers
  const underperformers = useMemo(() => {
    return [...data]
      .filter((d) => d.conversionGap < 0)
      .sort((a, b) => a.conversionGap - b.conversionGap)
      .slice(0, 10)
  }, [data])

  // B2B Analysis
  const b2bData = useMemo(() => {
    return data
      .map((d) => ({
        sku: d.sku,
        b2bPercentage: d.orderedProductSales > 0 ? (d.orderedProductSalesB2B / d.orderedProductSales) * 100 : 0,
        b2bRevenue: d.orderedProductSalesB2B,
        totalRevenue: d.orderedProductSales,
      }))
      .sort((a, b) => b.b2bPercentage - a.b2bPercentage)
      .slice(0, 15)
  }, [data])

  // Top 20% Analysis
  const top20Analysis = useMemo(() => {
    if (data.length === 0)
      return {
        byTraffic: [],
        byVelocity: [],
        byConversion: [],
        trafficSalesPercent: 0,
        velocitySalesPercent: 0,
        conversionSalesPercent: 0,
        totalSales: 0,
      }
    const filteredData = selectedTier === "All" ? data : data.filter((d) => d.tier === selectedTier)
    if (filteredData.length === 0)
      return {
        byTraffic: [],
        byVelocity: [],
        byConversion: [],
        trafficSalesPercent: 0,
        velocitySalesPercent: 0,
        conversionSalesPercent: 0,
        totalSales: 0,
      }

    const top20Count = Math.max(1, Math.ceil(filteredData.length * 0.2))

    const byTraffic = [...filteredData].sort((a, b) => b.sessions - a.sessions).slice(0, top20Count)
    const byVelocity = [...filteredData].sort((a, b) => b.dailyVelocity - a.dailyVelocity).slice(0, top20Count)
    const byConversion = [...filteredData]
      .sort((a, b) => b.unitSessionPercentage - a.unitSessionPercentage)
      .slice(0, top20Count)

    const totalSales = filteredData.reduce((sum, d) => sum + d.orderedProductSales, 0)
    const top20TrafficSales = byTraffic.reduce((sum, d) => sum + d.orderedProductSales, 0)
    const top20VelocitySales = byVelocity.reduce((sum, d) => sum + d.orderedProductSales, 0)
    const top20ConversionSales = byConversion.reduce((sum, d) => sum + d.orderedProductSales, 0)

    return {
      byTraffic,
      byVelocity,
      byConversion,
      trafficSalesPercent: totalSales > 0 ? (top20TrafficSales / totalSales) * 100 : 0,
      velocitySalesPercent: totalSales > 0 ? (top20VelocitySales / totalSales) * 100 : 0,
      conversionSalesPercent: totalSales > 0 ? (top20ConversionSales / totalSales) * 100 : 0,
      totalSales,
    }
  }, [data, selectedTier])

  // Sales vs Conversion Data
  const salesVsConversionData = useMemo(() => {
    if (data.length === 0) return []
    const filteredData = selectedTier === "All" ? data : data.filter((d) => d.tier === selectedTier)

    return filteredData.map((d) => ({
      sku: d.sku,
      sales: d.orderedProductSales,
      conversion: d.unitSessionPercentage,
      sessions: d.sessions,
      tier: d.tier,
    }))
  }, [data, selectedTier])

  // SKUs by Tier
  const skusByTier = useMemo(() => {
    const tierGroups: Record<
      string,
      { skus: SKUData[]; totalRevenue: number; avgConversion: number; totalSessions: number }
    > = {}

    data.forEach((d) => {
      if (!tierGroups[d.tier]) {
        tierGroups[d.tier] = { skus: [], totalRevenue: 0, avgConversion: 0, totalSessions: 0 }
      }
      tierGroups[d.tier].skus.push(d)
      tierGroups[d.tier].totalRevenue += d.orderedProductSales
      tierGroups[d.tier].avgConversion += d.unitSessionPercentage
      tierGroups[d.tier].totalSessions += d.sessions
    })

    Object.keys(tierGroups).forEach((tier) => {
      if (tierGroups[tier].skus.length > 0) {
        tierGroups[tier].avgConversion /= tierGroups[tier].skus.length
      }
    })

    return tierGroups
  }, [data])

  const kpiItems = [
    { label: "Total Revenue", value: `$${(kpis.totalRevenue / 1000).toFixed(0)}K`, icon: DollarSign, color: "blue" },
    { label: "B2B Revenue", value: `$${(kpis.b2bRevenue / 1000).toFixed(0)}K`, icon: Target, color: "green" },
    { label: "Total Sessions", value: kpis.totalSessions.toLocaleString(), icon: TrendingUp, color: "purple" },
    { label: "Avg Conversion", value: `${kpis.avgConversion.toFixed(1)}%`, icon: ShoppingCart, color: "orange" },
    { label: "Avg Buy Box", value: `${kpis.avgBuyBox.toFixed(1)}%`, icon: Package, color: "red" },
    { label: "Units Sold", value: kpis.totalUnits.toLocaleString(), icon: Package, color: "indigo" },
  ]

  const quadrantConfig = [
    {
      name: "Stars",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
      textColor: "text-green-700",
      desc: "High Traffic + High Conversion",
    },
    {
      name: "Question Marks",
      bgColor: "bg-yellow-50",
      borderColor: "border-yellow-200",
      textColor: "text-yellow-700",
      desc: "High Traffic + Low Conversion",
    },
    {
      name: "Cash Cows",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      textColor: "text-blue-700",
      desc: "Low Traffic + High Conversion",
    },
    {
      name: "Dogs",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      textColor: "text-red-700",
      desc: "Low Traffic + Low Conversion",
    },
  ]

  // Show upload screen if no data
  if (data.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">E-Commerce Analytics Dashboard</h1>
            <p className="text-gray-600">Upload your Amazon Business Report to get started</p>
          </div>

          <FileUploader onDataLoaded={setData} />

          <div className="text-center mt-4">
            <button
              onClick={() => setData(generateSampleData())}
              className="text-blue-600 hover:text-blue-800 underline text-sm font-semibold"
            >
              Or try with sample data (85 SKUs)
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">E-Commerce Analytics Dashboard</h1>
            <p className="text-gray-600">Analyzing {data.length} SKUs</p>
          </div>
          <button
            onClick={() => setData([])}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Upload New Data
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex items-center gap-4">
            <label className="font-semibold text-gray-700">Filter by Tier:</label>
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="All">All Tiers</option>
              {[...new Set(data.map((d) => d.tier))].sort().map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: "executive" as const, label: "Executive View" },
            { id: "actions" as const, label: "Action Items" },
            { id: "deepdive" as const, label: "Deep Dive" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === tab.id ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Executive View */}
        {activeTab === "executive" && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {kpiItems.map((kpi, i) => (
                <div key={i} className="bg-white rounded-lg shadow p-4">
                  <div className="flex items-center justify-between mb-2">
                    <KPIIcon icon={kpi.icon} color={kpi.color} />
                  </div>
                  <div className="text-xl font-bold text-gray-900">{kpi.value}</div>
                  <div className="text-sm text-gray-600">{kpi.label}</div>
                </div>
              ))}
            </div>

            {/* SKU Segmentation Matrix */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                SKU Segmentation Matrix (4-Quadrant BCG Analysis)
              </h2>
              <p className="text-sm text-gray-600 mb-4">Sessions vs Conversion Rate - Median lines divide quadrants</p>

              {/* Quadrant Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {quadrantConfig.map((q) => (
                  <div key={q.name} className={`${q.bgColor} p-4 rounded-lg border-2 ${q.borderColor}`}>
                    <div className="text-2xl font-bold text-gray-900">{quadrantSummary[q.name].count}</div>
                    <div className="text-xs font-semibold text-gray-700 mb-1">{q.name}</div>
                    <div className="text-xs text-gray-600">{q.desc}</div>
                    <div className="text-sm font-semibold text-gray-900 mt-2">
                      ${(quadrantSummary[q.name].revenue / 1000).toFixed(0)}K
                    </div>
                  </div>
                ))}
              </div>

              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 60, left: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="traffic"
                    name="Sessions"
                    label={{ value: "Sessions (Traffic)", position: "bottom", offset: 40 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="conversion"
                    name="Conversion Rate %"
                    label={{ value: "Conversion Rate (%)", angle: -90, position: "left", offset: 40 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-white p-3 rounded shadow-lg border">
                            <p className="font-semibold">{d.name}</p>
                            <p className="text-sm">
                              Quadrant: <strong>{d.quadrant}</strong>
                            </p>
                            <p className="text-sm">Sessions: {d.traffic.toLocaleString()}</p>
                            <p className="text-sm">Conversion: {d.conversion.toFixed(2)}%</p>
                            <p className="text-sm">Revenue: ${(d.revenue / 1000).toFixed(1)}K</p>
                            <p className="text-sm text-gray-600">{d.callToAction}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Scatter data={matrixData.chartData} fill="#3b82f6">
                    {matrixData.chartData.map((entry, index) => {
                      const colorMap: Record<string, string> = {
                        Stars: "#10b981",
                        "Question Marks": "#f59e0b",
                        "Cash Cows": "#3b82f6",
                        Dogs: "#ef4444",
                      }
                      return <Cell key={`cell-${index}`} fill={colorMap[entry.quadrant]} />
                    })}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Strategic Insights:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <strong className="text-green-700">Stars ({quadrantSummary["Stars"].count} SKUs):</strong>
                    <p className="text-gray-700">Protect pricing, maintain buy box, invest in advertising</p>
                  </div>
                  <div>
                    <strong className="text-yellow-700">
                      Question Marks ({quadrantSummary["Question Marks"].count} SKUs):
                    </strong>
                    <p className="text-gray-700">Fix conversion: improve listings, reviews, pricing</p>
                  </div>
                  <div>
                    <strong className="text-blue-700">Cash Cows ({quadrantSummary["Cash Cows"].count} SKUs):</strong>
                    <p className="text-gray-700">Scale traffic: increase ad spend, SEO optimization</p>
                  </div>
                  <div>
                    <strong className="text-red-700">Dogs ({quadrantSummary["Dogs"].count} SKUs):</strong>
                    <p className="text-gray-700">Evaluate ROI, consider discontinuation or major pivot</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Top 20% Analysis Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <AnalysisCard
                title="Top 20% by Traffic"
                icon={Eye}
                iconColor="blue"
                description={`These ${top20Analysis.byTraffic.length} SKUs receive the most sessions and drive ${top20Analysis.trafficSalesPercent.toFixed(1)}% of total sales.`}
              >
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {top20Analysis.byTraffic.slice(0, 10).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium text-gray-900">{item.sku}</span>
                        <span className="text-xs text-gray-500 ml-2">{item.tier}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-blue-600">
                          {item.sessions.toLocaleString()} sessions
                        </div>
                        <div className="text-xs text-gray-500">
                          ${(item.orderedProductSales / 1000).toFixed(1)}K sales
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Contribution:</strong> {top20Analysis.trafficSalesPercent.toFixed(1)}% of total revenue
                  </p>
                </div>
              </AnalysisCard>

              <AnalysisCard
                title="Top 20% by Daily Velocity"
                icon={Zap}
                iconColor="green"
                description={`These ${top20Analysis.byVelocity.length} SKUs have the fastest daily sales rate and drive ${top20Analysis.velocitySalesPercent.toFixed(1)}% of total sales.`}
              >
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {top20Analysis.byVelocity.slice(0, 10).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium text-gray-900">{item.sku}</span>
                        <span className="text-xs text-gray-500 ml-2">{item.tier}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-green-600">
                          {item.dailyVelocity.toFixed(1)} units/day
                        </div>
                        <div className="text-xs text-gray-500">
                          ${(item.orderedProductSales / 1000).toFixed(1)}K sales
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    <strong>Contribution:</strong> {top20Analysis.velocitySalesPercent.toFixed(1)}% of total revenue
                  </p>
                </div>
              </AnalysisCard>

              <AnalysisCard
                title="Top 20% by Conversion"
                icon={Target}
                iconColor="orange"
                description={`These ${top20Analysis.byConversion.length} SKUs convert best and drive ${top20Analysis.conversionSalesPercent.toFixed(1)}% of total sales.`}
              >
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {top20Analysis.byConversion.slice(0, 10).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium text-gray-900">{item.sku}</span>
                        <span className="text-xs text-gray-500 ml-2">{item.tier}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-orange-600">
                          {item.unitSessionPercentage.toFixed(2)}%
                        </div>
                        <div className="text-xs text-gray-500">
                          ${(item.orderedProductSales / 1000).toFixed(1)}K sales
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-orange-50 rounded-lg">
                  <p className="text-sm text-orange-800">
                    <strong>Contribution:</strong> {top20Analysis.conversionSalesPercent.toFixed(1)}% of total revenue
                  </p>
                </div>
              </AnalysisCard>
            </div>

            {/* Sales vs Conversion Analysis */}
            <AnalysisCard
              title="Sales vs Conversion Analysis"
              icon={BarChart3}
              iconColor="purple"
              description="Scatter plot showing the relationship between sales revenue and conversion rate. Identify SKUs that convert well but have low sales (opportunity) vs high sales with low conversion (risk)."
            >
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 60, left: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="sales"
                    name="Sales"
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
                    label={{ value: "Ordered Product Sales ($)", position: "bottom", offset: 40 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="conversion"
                    name="Conversion %"
                    label={{ value: "Conversion Rate (%)", angle: -90, position: "left", offset: 40 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-white p-3 rounded shadow-lg border">
                            <p className="font-semibold">{d.sku}</p>
                            <p className="text-sm">
                              Tier: <strong>{d.tier}</strong>
                            </p>
                            <p className="text-sm">Sales: ${(d.sales / 1000).toFixed(1)}K</p>
                            <p className="text-sm">Conversion: {d.conversion.toFixed(2)}%</p>
                            <p className="text-sm">Sessions: {d.sessions.toLocaleString()}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Scatter data={salesVsConversionData} fill="#8b5cf6">
                    {salesVsConversionData.map((entry, index) => {
                      const tierColors: Record<string, string> = {
                        "Tier 1": "#3b82f6",
                        "Tier 2": "#10b981",
                        "Tier 3": "#f59e0b",
                      }
                      return <Cell key={`cell-${index}`} fill={tierColors[entry.tier] || "#8b5cf6"} />
                    })}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <div className="mt-4 flex gap-4 justify-center flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-sm text-gray-600">Tier 1</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-sm text-gray-600">Tier 2</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <span className="text-sm text-gray-600">Tier 3</span>
                </div>
              </div>
            </AnalysisCard>

            {/* SKU Distribution by Tier */}
            <AnalysisCard
              title="SKU Distribution by Product Tier"
              icon={Layers}
              iconColor="indigo"
              description="Breakdown of SKUs across product tiers showing count, revenue contribution, average conversion, and total sessions per tier."
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(skusByTier)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([tier, tierData]) => {
                    const tierColorMap: Record<string, { bg: string; border: string; text: string }> = {
                      "Tier 1": { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700" },
                      "Tier 2": { bg: "bg-green-50", border: "border-green-200", text: "text-green-700" },
                      "Tier 3": { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700" },
                    }
                    const colors = tierColorMap[tier] || {
                      bg: "bg-gray-50",
                      border: "border-gray-200",
                      text: "text-gray-700",
                    }

                    return (
                      <div key={tier} className={`${colors.bg} border-2 ${colors.border} rounded-lg p-4`}>
                        <div className={`text-lg font-bold ${colors.text} mb-3`}>{tier}</div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">SKU Count:</span>
                            <span className="font-semibold text-gray-900">{tierData.skus.length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Total Revenue:</span>
                            <span className="font-semibold text-gray-900">
                              ${(tierData.totalRevenue / 1000).toFixed(0)}K
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Avg Conversion:</span>
                            <span className="font-semibold text-gray-900">{tierData.avgConversion.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Total Sessions:</span>
                            <span className="font-semibold text-gray-900">
                              {tierData.totalSessions.toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-500 mb-2">Top SKUs by Revenue:</p>
                          <div className="space-y-1">
                            {tierData.skus
                              .sort((a, b) => b.orderedProductSales - a.orderedProductSales)
                              .slice(0, 5)
                              .map((sku, idx) => (
                                <div key={idx} className="flex justify-between text-xs">
                                  <span className="text-gray-700 truncate max-w-[120px]">{sku.sku}</span>
                                  <span className="text-gray-900 font-medium">
                                    ${(sku.orderedProductSales / 1000).toFixed(1)}K
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </AnalysisCard>

            {/* Tier Performance & Sales Class */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Revenue by Tier</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={tierData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="tier" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => `$${(value / 1000).toFixed(0)}K`} />
                    <Bar dataKey="revenue" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Sales Class Distribution</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={salesClassData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {salesClassData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `$${(value / 1000).toFixed(0)}K`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Action Items */}
        {activeTab === "actions" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Call to Action Breakdown</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ctaData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="action" angle={-15} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#3b82f6" name="SKU Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <AlertTriangle className="text-red-600" size={24} />
                Top 10 Underperformers
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Conversion Gap
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sessions</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {underperformers.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.sku}</td>
                        <td className="px-4 py-3 text-sm text-red-600 font-semibold">
                          {item.conversionGap.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          ${(item.orderedProductSales / 1000).toFixed(1)}K
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">{item.sessions.toLocaleString()}</td>
                        <td className="px-4 py-3 text-sm">
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                            {item.callToAction}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Deep Dive */}
        {activeTab === "deepdive" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Top 15 SKUs by B2B Revenue %</h2>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={b2bData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="sku" type="category" width={100} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                  <Bar dataKey="b2bPercentage" fill="#10b981" name="B2B %" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Complete SKU Data</h2>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Sessions</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Conversion</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Buy Box</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tier</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(selectedTier === "All" ? data : data.filter((d) => d.tier === selectedTier)).map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-3 py-2 font-medium text-gray-900">{item.sku}</td>
                        <td className="px-3 py-2 text-gray-900">${(item.orderedProductSales / 1000).toFixed(1)}K</td>
                        <td className="px-3 py-2 text-gray-900">{item.sessions.toLocaleString()}</td>
                        <td className="px-3 py-2 text-gray-900">{item.unitSessionPercentage.toFixed(2)}%</td>
                        <td className="px-3 py-2 text-gray-900">{item.buyBoxPercentage.toFixed(1)}%</td>
                        <td className="px-3 py-2 text-gray-900">{item.tier}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
