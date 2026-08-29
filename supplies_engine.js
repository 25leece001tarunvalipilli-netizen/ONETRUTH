/**
 * ONE TRUTH: Critical Life-Support & Supplies Telemetry Engine
 * Models Oxygen Cylinders, LMO bulk tanks, Blood Bank ABO/Rh reserves, and Critical Pharmacy inventory.
 */
class OneTruthSuppliesEngine {
  constructor() {
    this.lmoTank = {
      capacityLiters: 10000,
      currentLevelLiters: 7420,
      currentPressureBar: 4.2,
      optimalPressureMin: 3.8,
      optimalPressureMax: 4.5,
      lastRefillDate: '2026-07-26',
      nextScheduledDelivery: '2026-07-30 (Linde Cryogenic Tanker #84)'
    };

    this.cylinders = [
      { id: 'CYL-D-ICU', ward: 'ICU', type: 'Type D (46.7L)', inUse: 12, standby: 4, empty: 2, pressureAvgPsi: 2000, status: 'OPTIMAL' },
      { id: 'CYL-D-MICU', ward: 'Medical ICU', type: 'Type D (46.7L)', inUse: 10, standby: 3, empty: 1, pressureAvgPsi: 1950, status: 'OPTIMAL' },
      { id: 'CYL-B-GW-A', ward: 'General Ward A', type: 'Type B (10L)', inUse: 14, standby: 6, empty: 4, pressureAvgPsi: 1800, status: 'MODERATE' },
      { id: 'CYL-B-GW-B', ward: 'General Ward B', type: 'Type B (10L)', inUse: 12, standby: 6, empty: 3, pressureAvgPsi: 1850, status: 'MODERATE' },
      { id: 'CYL-B-PEDS', ward: 'Pediatrics', type: 'Type B (10L)', inUse: 8, standby: 4, empty: 2, pressureAvgPsi: 2050, status: 'OPTIMAL' },
      { id: 'CYL-B-AMB', ward: 'Emergency Transport', type: 'Type B (10L Portable)', inUse: 6, standby: 4, empty: 0, pressureAvgPsi: 2100, status: 'STANDBY READY' }
    ];

    this.bloodBank = {
      summary: { totalUnits: 117, prbcUnits: 68, ffpUnits: 28, plateletUnits: 13, cryoUnits: 8 },
      groups: [
        { type: 'O-', units: 4, threshold: 8, status: 'CRITICAL', donorCompatibility: 'Universal Red Cell Donor', reserved: 2, expiringIn48h: 0 },
        { type: 'O+', units: 28, threshold: 15, status: 'OPTIMAL', donorCompatibility: 'Can donate to O+, A+, B+, AB+', reserved: 6, expiringIn48h: 1 },
        { type: 'A-', units: 7, threshold: 8, status: 'MODERATE', donorCompatibility: 'Can donate to A-, A+, AB-, AB+', reserved: 2, expiringIn48h: 0 },
        { type: 'A+', units: 22, threshold: 12, status: 'OPTIMAL', donorCompatibility: 'Can donate to A+, AB+', reserved: 4, expiringIn48h: 2 },
        { type: 'B-', units: 5, threshold: 6, status: 'LOW', donorCompatibility: 'Can donate to B-, B+, AB-, AB+', reserved: 1, expiringIn48h: 0 },
        { type: 'B+', units: 34, threshold: 15, status: 'OPTIMAL', donorCompatibility: 'Can donate to B+, AB+', reserved: 5, expiringIn48h: 1 },
        { type: 'AB-', units: 3, threshold: 5, status: 'CRITICAL', donorCompatibility: 'Can donate to AB-, AB+', reserved: 1, expiringIn48h: 0 },
        { type: 'AB+', units: 14, threshold: 8, status: 'OPTIMAL', donorCompatibility: 'Universal Red Cell Recipient', reserved: 3, expiringIn48h: 1 }
      ],
      activeHolds: [
        { patientId: 'MCH-0001045', ward: 'ICU', bloodGroup: 'O-', units: 2, component: 'PRBC', clinicalReason: 'Severe GI Hemorrhage (Pre-op)', status: 'CROSS-MATCHED' },
        { patientId: 'MCH-0001120', ward: 'Medical ICU', bloodGroup: 'B+', units: 2, component: 'FFP', clinicalReason: 'Coagulopathy Correction', status: 'ISSUED' },
        { patientId: 'MCH-0001278', ward: 'General Ward A', bloodGroup: 'A+', units: 1, component: 'Platelets', clinicalReason: 'Thrombocytopenia (Chemo)', status: 'RESERVED' }
      ]
    };

    this.pharmacy = [
      { id: 'MED-01', name: 'Norepinephrine 4mg/4mL', category: 'ICU Inotrope', erpStock: 48, shelfStock: 44, variance: -4, burnRatePerDay: 12, unit: 'Amps', minSafetyDays: 3, status: 'REORDER TRIGGERED', batchExpiry: '2027-02-15' },
      { id: 'MED-02', name: 'Epinephrine 1mg/1mL', category: 'Emergency Resuscitation', erpStock: 120, shelfStock: 120, variance: 0, burnRatePerDay: 8, unit: 'Amps', minSafetyDays: 7, status: 'OPTIMAL', batchExpiry: '2026-11-30' },
      { id: 'MED-03', name: 'Meropenem 1g Injection', category: 'Critical Antibiotic', erpStock: 95, shelfStock: 88, variance: -7, burnRatePerDay: 18, unit: 'Vials', minSafetyDays: 5, status: 'MODERATE', batchExpiry: '2027-06-20' },
      { id: 'MED-04', name: 'Vancomycin 1g Injection', category: 'Critical Antibiotic', erpStock: 64, shelfStock: 64, variance: 0, burnRatePerDay: 10, unit: 'Vials', minSafetyDays: 5, status: 'OPTIMAL', batchExpiry: '2027-04-10' },
      { id: 'MED-05', name: 'Propofol 1% 20mL', category: 'ICU Sedation', erpStock: 50, shelfStock: 46, variance: -4, burnRatePerDay: 15, unit: 'Vials', minSafetyDays: 3, status: 'LOW STOCK', batchExpiry: '2026-10-15' },
      { id: 'MED-06', name: 'Fentanyl 50mcg/mL (2mL)', category: 'ICU Analgesia (Schedule II)', erpStock: 30, shelfStock: 30, variance: 0, burnRatePerDay: 6, unit: 'Amps', minSafetyDays: 4, status: 'OPTIMAL', batchExpiry: '2027-01-05' },
      { id: 'MED-07', name: 'Human Actrapid Insulin 100IU', category: 'Endocrine Emergency', erpStock: 40, shelfStock: 39, variance: -1, burnRatePerDay: 5, unit: 'Vials', minSafetyDays: 7, status: 'OPTIMAL', batchExpiry: '2026-12-01' },
      { id: 'MED-08', name: 'Normal Saline 0.9% 500mL', category: 'IV Crystalloids', erpStock: 450, shelfStock: 440, variance: -10, burnRatePerDay: 65, unit: 'Bottles', minSafetyDays: 6, status: 'OPTIMAL', batchExpiry: '2028-08-30' }
    ];
  }

  /**
   * Computes dynamic hourly oxygen consumption and time to runout based on live ICU & Ward census
   */
  getOxygenTelemetry(activeInpatients) {
    const icuPatients = activeInpatients.filter(p => p.ward && (p.ward.includes('ICU') || p.ward.includes('intensive'))).length || 22;
    const wardPatients = Math.max(0, activeInpatients.length - icuPatients) || 36;

    // ICU patient burns avg 8.5 L/min on high flow / ventilator; Ward patient burns avg 2.0 L/min
    const totalFlowLitersPerMin = (icuPatients * 8.5) + (wardPatients * 2.0);
    const flowLitersPerHour = totalFlowLitersPerMin * 60;
    
    // Gaseous oxygen yield from liquid oxygen: 1 L liquid = approx 860 L gas
    const gasEquivalentLiters = this.lmoTank.currentLevelLiters * 860;
    const hoursRemaining = Math.round((gasEquivalentLiters / flowLitersPerHour) * 10) / 10;
    const daysRemaining = (hoursRemaining / 24.0).toFixed(1);

    let status = 'NORMAL RESERVE';
    if (hoursRemaining < 48) status = 'CRITICAL REFILL REQUIRED';
    else if (hoursRemaining < 72) status = 'LOW RESERVE ALERT';

    return {
      tankLevelLiters: this.lmoTank.currentLevelLiters,
      tankCapacityLiters: this.lmoTank.capacityLiters,
      tankPct: Math.round((this.lmoTank.currentLevelLiters / this.lmoTank.capacityLiters) * 100),
      pressureBar: this.lmoTank.currentPressureBar,
      flowRateLpm: Math.round(totalFlowLitersPerMin * 10) / 10,
      hoursRemaining: hoursRemaining,
      daysRemaining: daysRemaining,
      status: status,
      nextScheduledDelivery: this.lmoTank.nextScheduledDelivery,
      totalCylindersAvailable: this.cylinders.reduce((acc, c) => acc + c.inUse + c.standby, 0),
      totalCylindersStandby: this.cylinders.reduce((acc, c) => acc + c.standby, 0),
      totalCylindersEmpty: this.cylinders.reduce((acc, c) => acc + c.empty, 0)
    };
  }

  getBloodBankTelemetry() {
    const criticalGroups = this.bloodBank.groups.filter(g => g.status === 'CRITICAL' || g.status === 'LOW');
    const totalUnits = this.bloodBank.groups.reduce((acc, g) => acc + g.units, 0);
    const expiringSoon = this.bloodBank.groups.reduce((acc, g) => acc + g.expiringIn48h, 0);

    return {
      totalUnits: totalUnits,
      criticalShortages: criticalGroups.length,
      expiringIn48h: expiringSoon,
      groups: this.bloodBank.groups,
      activeHolds: this.bloodBank.activeHolds,
      summary: this.bloodBank.summary
    };
  }

  getPharmacyTelemetry() {
    const items = this.pharmacy.map(item => {
      const daysOfSupply = Math.round((item.shelfStock / item.burnRatePerDay) * 10) / 10;
      let health = 'OPTIMAL';
      if (daysOfSupply <= item.minSafetyDays) health = 'CRITICAL REORDER';
      else if (daysOfSupply <= item.minSafetyDays + 2) health = 'LOW STOCK';

      return {
        ...item,
        daysOfSupply: daysOfSupply,
        calculatedHealth: health
      };
    });

    const totalDiscrepancies = items.filter(i => i.variance !== 0).length;
    const reorderNeeded = items.filter(i => i.daysOfSupply <= i.minSafetyDays).length;

    return {
      items: items,
      totalDiscrepancies: totalDiscrepancies,
      reorderNeededCount: reorderNeeded
    };
  }
}

window.OneTruthSuppliesEngine = OneTruthSuppliesEngine;
