import React, { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatINR } from '../lib/utils';

interface EmiCalculatorProps {
  defaultPrice?: number;
}

export const EmiCalculator: React.FC<EmiCalculatorProps> = ({ defaultPrice = 25000000 }) => {
  const safeDefault = defaultPrice > 500000 ? defaultPrice : 25000000;
  const [propertyPrice, setPropertyPrice] = useState<number>(safeDefault);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(8.65);
  const [tenureYears, setTenureYears] = useState<number>(20);

  const metrics = useMemo(() => {
    const downPayment = Math.round((propertyPrice * downPaymentPct) / 100);
    const principal = Math.max(0, propertyPrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let monthlyEmi = 0;
    if (monthlyRate > 0 && months > 0) {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
    } else if (months > 0) {
      monthlyEmi = principal / months;
    }

    const totalPayable = monthlyEmi * months;
    const totalInterest = Math.max(0, totalPayable - principal);

    return {
      downPayment,
      principal,
      monthlyEmi: Math.round(monthlyEmi),
      totalInterest: Math.round(totalInterest),
      totalPayable: Math.round(totalPayable),
    };
  }, [propertyPrice, downPaymentPct, interestRate, tenureYears]);

  const chartData = [
    { name: 'Principal Loan', value: metrics.principal },
    { name: 'Total Interest', value: metrics.totalInterest },
  ];

  return (
    <div className="bg-white border border-[#E8E3DA] p-6 lg:p-8 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#E8E3DA] pb-4">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#171717]">
            Home Loan EMI Calculator
          </h3>
          <p className="text-xs text-[#77736D] mt-1">
            Interactive reducing-balance repayment estimate
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] uppercase tracking-[0.08em] text-[#77736D]">
            Estimated Monthly EMI
          </p>
          <p className="font-display text-3xl font-medium text-[#171717] tabular-nums">
            ₹{metrics.monthlyEmi.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Property Price */}
          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#77736D] font-medium">Property Price</span>
              <span className="font-semibold text-[#171717] tabular-nums">
                {formatINR(propertyPrice)}
              </span>
            </div>
            <input
              type="range"
              min={2500000}
              max={150000000}
              step={500000}
              value={propertyPrice}
              onChange={(e) => setPropertyPrice(Number(e.target.value))}
              className="lux-slider w-full"
            />
          </label>

          {/* Down Payment */}
          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#77736D] font-medium">Down Payment</span>
              <span className="font-semibold text-[#171717] tabular-nums">
                {downPaymentPct}% · {formatINR(metrics.downPayment)}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={1}
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              className="lux-slider w-full"
            />
          </label>

          {/* Interest Rate */}
          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#77736D] font-medium">Annual Interest Rate</span>
              <span className="font-semibold text-[#171717] tabular-nums">
                {interestRate.toFixed(2)}% p.a.
              </span>
            </div>
            <input
              type="range"
              min={6.5}
              max={13}
              step={0.05}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="lux-slider w-full"
            />
          </label>

          {/* Tenure */}
          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#77736D] font-medium">Loan Tenure</span>
              <span className="font-semibold text-[#171717] tabular-nums">
                {tenureYears} years ({tenureYears * 12} EMIs)
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="lux-slider w-full"
            />
          </label>
        </div>

        {/* Breakdown Visual Chart */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4">
          <div className="w-full h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="none"
                >
                  <Cell fill="#171717" />
                  <Cell fill="#B99A68" />
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value || 0))}
                  contentStyle={{
                    background: '#171717',
                    border: '1px solid #B99A68',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    borderRadius: '4px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="w-full grid grid-cols-2 gap-3 text-xs border-t border-[#E8E3DA] pt-4">
            <div>
              <p className="text-[#77736D]">Loan Principal</p>
              <p className="font-semibold text-[#171717] tabular-nums mt-0.5">
                {formatINR(metrics.principal)}
              </p>
            </div>
            <div>
              <p className="text-[#77736D]">Total Interest</p>
              <p className="font-semibold text-[#B99A68] tabular-nums mt-0.5">
                {formatINR(metrics.totalInterest)}
              </p>
            </div>
            <div className="col-span-2 pt-2 border-t border-[#E8E3DA] flex justify-between">
              <span className="text-[#77736D]">Total Payable Amount</span>
              <span className="font-semibold text-[#171717] tabular-nums">
                {formatINR(metrics.totalPayable)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#77736D] leading-relaxed">
        Disclaimer: Figures shown are illustrative estimates calculated using the standard
        reducing-balance EMI formula and do not constitute a loan approval, lender quote, or
        financial advice.
      </p>
    </div>
  );
};
