/**
 * ONE TRUTH: Hospital Operations Control Tower
 * Central Reconciliation Engine (The Truth Layer)
 * 
 * Implements:
 * 1. Standardization & Normalization (Wards, Dates, Priorities, Patient IDs)
 * 2. Entity Matching & Disambiguation (MCH-000XXXX <-> XXXX)
 * 3. Conflict Detection & Classification (RECONCILED, SOURCE_CONFLICT, MISSING_DATA, INVALID_TIMESTAMP, IDENTITY_CONFLICT, UNRESOLVED)
 * 4. Explicit Reconciliation Rules (Authoritative HIS, Manual Physical Verification, Lab SLAs)
 * 5. Data Confidence Scoring Engine
 * 6. Unified Operational Model Generator (Census, Capacity, Flow Bottlenecks)
 */

(function(window) {
  'use strict';

  // Master Ward Definitions & Fixed Bed Capacities
  const WARD_CAPACITIES = {
    'ICU': 12,
    'Medical ICU': 10,
    'General Ward A': 30,
    'General Ward B': 30,
    'Pediatrics': 16
  };

  const TOTAL_HOSPITAL_BEDS = Object.values(WARD_CAPACITIES).reduce((a, b) => a + b, 0); // 98 beds

  // Normalization Dictionaries
  const WARD_ALIASES = {
    // Pediatrics variations
    'paediatrics': 'Pediatrics',
    'paediatrics ': 'Pediatrics',
    'pediatrics': 'Pediatrics',
    'pediatrics ': 'Pediatrics',
    'paediatric': 'Pediatrics',
    'pediatric': 'Pediatrics',
    'peds': 'Pediatrics',
    'ped': 'Pediatrics',

    // General Ward A variations
    'gen ward a': 'General Ward A',
    'gen ward a ': 'General Ward A',
    'general ward a': 'General Ward A',
    'general ward - a': 'General Ward A',
    'gen ward - a': 'General Ward A',
    'ward a': 'General Ward A',
    'gen a': 'General Ward A',

    // General Ward B variations
    'gen ward b': 'General Ward B',
    'gen ward b ': 'General Ward B',
    'general ward b': 'General Ward B',
    'general ward - b': 'General Ward B',
    'gen ward - b': 'General Ward B',
    'ward b': 'General Ward B',
    'gen b': 'General Ward B',

    // ICU variations
    'icu': 'ICU',
    'icu ': 'ICU',
    'i.c.u.': 'ICU',
    'i.c.u': 'ICU',
    'intensive care unit': 'ICU',
    'main icu': 'ICU',

    // Medical ICU variations
    'micu': 'Medical ICU',
    'micu ': 'Medical ICU',
    'medical icu': 'Medical ICU',
    'm.i.c.u.': 'Medical ICU',
    'm.i.c.u': 'Medical ICU',
    'med icu': 'Medical ICU'
  };

  const PRIORITY_SLAS = {
    'STAT': { minutes: 60, label: 'Stat Emergency (< 1 hour)' },
    'URGENT': { minutes: 240, label: 'Urgent Priority (< 4 hours)' },
    'ROUTINE': { minutes: 720, label: 'Routine Priority (< 12 hours)' }
  };

  // Month map for 01-Jul-26 parsing
  const MONTH_MAP = {
    'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'jun': 5,
    'jul': 6, 'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11
  };

  class OneTruthReconciliationEngine {
    constructor() {
      this.rawHIS = [];
      this.rawLab = [];
      this.rawBed = [];

      this.normalizedHIS = [];
      this.normalizedLab = [];
      this.normalizedBed = [];

      this.conflicts = [];
      this.auditLog = [];
      this.overrides = {}; // Key: conflictId, Value: { resolution, note, resolvedBy, timestamp }

      this.patientMap = new Map(); // patientId -> { hisRecords: [], labOrders: [] }
      this.dateRange = { start: '2026-07-01', end: '2026-07-30' };
      this.allDates = [];

      this.initialized = false;
    }

    /**
     * Load raw datasets
     */
    loadData(hisData, labData, bedData) {
      this.rawHIS = Array.isArray(hisData) ? hisData : [];
      this.rawLab = Array.isArray(labData) ? labData : [];
      this.rawBed = Array.isArray(bedData) ? bedData : [];

      this.reconcileAll();
      this.initialized = true;
      return this;
    }

    /**
     * Main execution pipeline
     */
    reconcileAll() {
      this.conflicts = [];
      this.patientMap.clear();

      // Step 1: Standardization & Normalization
      this.normalizeHISData();
      this.normalizeLabData();
      this.normalizeBedData();

      // Step 2: Entity Matching & Patient Disambiguation
      this.matchEntities();

      // Step 3: Conflict Detection & Classification
      this.detectConflicts();

      // Step 4: Generate Master Timeline Dates
      this.generateDateList();

      console.log(`[OneTruth Engine] Reconciliation complete. HIS: ${this.normalizedHIS.length}, LAB: ${this.normalizedLab.length}, BED: ${this.normalizedBed.length}, Conflicts: ${this.conflicts.length}`);
    }

    /**
     * Standardize Ward Name
     */
    normalizeWard(rawWard) {
      if (!rawWard) return 'Unknown Ward';
      const clean = String(rawWard).trim().toLowerCase();
      return WARD_ALIASES[clean] || rawWard.trim();
    }

    /**
     * Parse Date strings from varied formats
     */
    parseDateTime(dateStr) {
      if (!dateStr) return null;
      if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
      
      const str = String(dateStr).trim();
      if (!str) return null;

      // 1. ISO or HIS format: YYYY-MM-DD HH:mm:ss or YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        const parts = str.split(' ');
        const [y, m, d] = parts[0].split('-').map(Number);
        let hh = 0, mm = 0, ss = 0;
        if (parts[1]) {
          const t = parts[1].split(':').map(Number);
          hh = t[0] || 0;
          mm = t[1] || 0;
          ss = t[2] || 0;
        }
        const dt = new Date(Date.UTC(y, m - 1, d, hh, mm, ss));
        return isNaN(dt.getTime()) ? null : dt;
      }

      // 2. Lab format: DD/MM/YYYY HH:mm or DD/MM/YYYY
      if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(str)) {
        const parts = str.split(' ');
        const [d, m, y] = parts[0].split('/').map(Number);
        let hh = 0, mm = 0, ss = 0;
        if (parts[1]) {
          const t = parts[1].split(':').map(Number);
          hh = t[0] || 0;
          mm = t[1] || 0;
          ss = t[2] || 0;
        }
        const dt = new Date(Date.UTC(y, m - 1, d, hh, mm, ss));
        return isNaN(dt.getTime()) ? null : dt;
      }

      // 3. Bed Sheet format: DD-Mon-YY (e.g. 01-Jul-26)
      if (/^\d{1,2}-[A-Za-z]{3}-\d{2}$/.test(str)) {
        const [d, mon, y] = str.split('-');
        const monthNum = MONTH_MAP[mon.toLowerCase()] !== undefined ? MONTH_MAP[mon.toLowerCase()] : 6;
        const fullYear = 2000 + Number(y);
        const dt = new Date(Date.UTC(fullYear, monthNum, Number(d), 8, 0, 0)); // 8:00 AM snapshot
        return isNaN(dt.getTime()) ? null : dt;
      }

      // Fallback Date constructor
      const fallback = new Date(str);
      return isNaN(fallback.getTime()) ? null : fallback;
    }

    /**
     * Format Date to YYYY-MM-DD
     */
    formatDate(dt) {
      if (!dt || !(dt instanceof Date) || isNaN(dt.getTime())) return null;
      return dt.toISOString().split('T')[0];
    }

    /**
     * Format Date to YYYY-MM-DD HH:mm
     */
    formatDateTime(dt) {
      if (!dt || !(dt instanceof Date) || isNaN(dt.getTime())) return 'N/A';
      return dt.toISOString().replace('T', ' ').substring(0, 16);
    }

    /**
     * Normalize HIS Admissions / Discharges
     */
    normalizeHISData() {
      this.normalizedHIS = [];
      const seenPatientIds = new Set();

      this.rawHIS.forEach((row, idx) => {
        const rawId = String(row.patient_id || row.PatientId || '').trim();
        // Canonical patient ID: MCH-000XXXX
        const numericMatch = rawId.match(/(\d+)$/);
        const numericId = numericMatch ? parseInt(numericMatch[1], 10) : null;
        const canonicalId = numericId ? `MCH-${String(numericId).padStart(7, '0')}` : rawId;

        const admDate = this.parseDateTime(row.admission_datetime || row.admission_date || row.AdmissionDate);
        const disDate = this.parseDateTime(row.discharge_datetime || row.discharge_date || row.DischargeDate);
        const ward = this.normalizeWard(row.ward || row.Ward);
        const dept = String(row.admitting_department || row.department || row.Department || '').trim();
        const age = parseInt(row.age || row.Age, 10) || 0;
        const gender = String(row.gender || row.Gender || '').trim().toUpperCase().startsWith('M') ? 'M' : 'F';

        const isDuplicate = seenPatientIds.has(canonicalId);
        seenPatientIds.add(canonicalId);

        const record = {
          recordId: `HIS-${idx + 1}`,
          rawPatientId: rawId,
          patientId: canonicalId,
          numericId: numericId,
          admissionDate: admDate,
          admissionDateStr: this.formatDateTime(admDate),
          dischargeDate: disDate,
          dischargeDateStr: disDate ? this.formatDateTime(disDate) : 'Active / Still Admitted',
          ward: ward,
          rawWard: row.ward || row.Ward,
          department: dept,
          age: age,
          gender: gender,
          isDuplicate: isDuplicate,
          rawRow: row
        };

        this.normalizedHIS.push(record);
      });
    }

    /**
     * Normalize Lab Order-to-Result Data
     */
    normalizeLabData() {
      this.normalizedLab = [];

      this.rawLab.forEach((row, idx) => {
        const orderId = String(row.order_id || row.OrderId || `LAB-${idx + 1}`).trim();
        const rawPatientId = String(row.patient_id || row.PatientId || '').trim();
        const numericId = parseInt(rawPatientId, 10) || null;
        const canonicalId = numericId ? `MCH-${String(numericId).padStart(7, '0')}` : rawPatientId;

        const testName = String(row.test_name || row.TestName || '').trim();
        const orderDt = this.parseDateTime(row.ordered_at || row.OrderedAt);
        const collectDt = this.parseDateTime(row.collected_at || row.CollectedAt);
        const resultDt = this.parseDateTime(row.resulted_at || row.ResultedAt);

        // Normalize priority
        const rawPri = String(row.priority || row.Priority || '').trim().toUpperCase();
        let priority = 'ROUTINE';
        if (rawPri.includes('STAT')) priority = 'STAT';
        else if (rawPri.includes('URGENT')) priority = 'URGENT';

        const dept = String(row.department || row.Department || '').trim();

        // Calculate turnaround time (TAT)
        let tatMinutes = null;
        let isPending = false;
        let isInvalidTime = false;
        let isBreached = false;

        if (!resultDt) {
          isPending = true;
        } else if (orderDt && resultDt) {
          const diffMs = resultDt.getTime() - orderDt.getTime();
          tatMinutes = Math.round(diffMs / 60000);

          if (tatMinutes < 0) {
            isInvalidTime = true;
          }

          const sla = PRIORITY_SLAS[priority]?.minutes || 720;
          if (tatMinutes > sla) {
            isBreached = true;
          }
        }

        const record = {
          orderId: orderId,
          rawPatientId: rawPatientId,
          patientId: canonicalId,
          numericId: numericId,
          testName: testName,
          orderedAt: orderDt,
          orderedAtStr: this.formatDateTime(orderDt),
          collectedAt: collectDt,
          collectedAtStr: this.formatDateTime(collectDt),
          resultedAt: resultDt,
          resultedAtStr: resultDt ? this.formatDateTime(resultDt) : 'Pending Result (Un-resulted)',
          priority: priority,
          department: dept,
          tatMinutes: tatMinutes,
          tatHours: tatMinutes !== null ? (tatMinutes / 60).toFixed(1) : null,
          isPending: isPending,
          isInvalidTime: isInvalidTime,
          isBreached: isBreached,
          rawRow: row
        };

        this.normalizedLab.push(record);
      });
    }

    /**
     * Normalize Manual Bed Occupancy Data
     */
    normalizeBedData() {
      this.normalizedBed = [];

      this.rawBed.forEach((row, idx) => {
        const dateDt = this.parseDateTime(row.Date || row.date);
        const dateStr = this.formatDate(dateDt);
        const ward = this.normalizeWard(row.Ward || row.ward);
        const totalBeds = parseInt(row['Total Beds'] || row.total_beds || row.TotalBeds, 10) || WARD_CAPACITIES[ward] || 0;
        const occupied = parseInt(row.Occupied || row.occupied, 10) || 0;

        let rawAvail = row.Available !== undefined && row.Available !== null && String(row.Available).trim() !== '' 
          ? parseInt(row.Available, 10) 
          : null;
        const calculatedAvail = totalBeds - occupied;

        const remarks = String(row.Remarks || row.remarks || '').trim();

        const record = {
          recordId: `BED-${idx + 1}`,
          date: dateStr,
          dateDt: dateDt,
          ward: ward,
          rawWard: row.Ward || row.ward,
          totalBeds: totalBeds,
          occupied: occupied,
          available: rawAvail !== null ? rawAvail : calculatedAvail,
          isAvailableMissing: rawAvail === null,
          remarks: remarks,
          rawRow: row
        };

        this.normalizedBed.push(record);
      });
    }

    /**
     * Match Entities and Index by Patient
     */
    matchEntities() {
      // Map HIS records
      this.normalizedHIS.forEach(h => {
        if (!this.patientMap.has(h.patientId)) {
          this.patientMap.set(h.patientId, {
            patientId: h.patientId,
            numericId: h.numericId,
            hisRecords: [],
            labOrders: [],
            hasAdmission: true
          });
        }
        this.patientMap.get(h.patientId).hisRecords.push(h);
      });

      // Map Lab orders
      this.normalizedLab.forEach(l => {
        if (!this.patientMap.has(l.patientId)) {
          this.patientMap.set(l.patientId, {
            patientId: l.patientId,
            numericId: l.numericId,
            hisRecords: [],
            labOrders: [],
            hasAdmission: false
          });
        }
        this.patientMap.get(l.patientId).labOrders.push(l);
      });
    }

    /**
     * Conflict Detection & Classification Engine
     */
    detectConflicts() {
      let conflictCounter = 1;

      // 1. Identity Conflicts: Orphan Lab Orders (Patients with no HIS admission)
      this.patientMap.forEach(patient => {
        if (!patient.hasAdmission && patient.labOrders.length > 0) {
          patient.labOrders.forEach(order => {
            this.conflicts.push({
              conflictId: `CONF-ID-${conflictCounter++}`,
              type: 'IDENTITY_CONFLICT',
              severity: 'HIGH',
              entity: `Patient #${order.rawPatientId} (Order: ${order.orderId})`,
              patientId: order.patientId,
              orderId: order.orderId,
              date: order.orderedAtStr.split(' ')[0],
              department: order.department,
              description: `Lab order for '${order.testName}' created for patient #${order.rawPatientId}, but NO corresponding admission record exists in HIS.`,
              sourceA: { name: 'Laboratory Feed', value: `Order ${order.orderId}, Test: ${order.testName}` },
              sourceB: { name: 'HIS Admissions', value: 'Record Not Found (Unadmitted / Outpatient)' },
              ruleApplied: 'Maintain separate identity; flag as orphan lab record. Do NOT silently merge or drop.',
              resolutionStatus: 'ACTIVE',
              suggestedAction: 'Route to OPD/Emergency triage to verify outpatient registration.'
            });
          });
        }
      });

      // 2. Identity Conflicts: HIS Duplicate Admissions
      this.normalizedHIS.filter(h => h.isDuplicate).forEach(h => {
        this.conflicts.push({
          conflictId: `CONF-DUP-${conflictCounter++}`,
          type: 'IDENTITY_CONFLICT',
          severity: 'MEDIUM',
          entity: `Patient ID: ${h.patientId}`,
          patientId: h.patientId,
          date: h.admissionDateStr.split(' ')[0],
          ward: h.ward,
          description: `Duplicate admission entry detected in HIS extract for patient ${h.patientId} on ${h.admissionDateStr}.`,
          sourceA: { name: 'HIS Primary Entry', value: `Admitted ${h.admissionDateStr} (${h.ward})` },
          sourceB: { name: 'HIS Secondary Entry', value: `Duplicate row in export` },
          ruleApplied: 'Authoritative deduplication: Single active stay recognized per patient episode.',
          resolutionStatus: 'AUTO_RESOLVED',
          suggestedAction: 'HIS database export pipeline needs primary key constraint on patient_id + admission_datetime.'
        });
      });

      // 3. Lab Missing Data & Timestamps
      this.normalizedLab.filter(l => l.isPending).forEach(l => {
        this.conflicts.push({
          conflictId: `CONF-LAB-PEND-${conflictCounter++}`,
          type: 'MISSING_DATA',
          severity: 'HIGH',
          entity: `Order: ${l.orderId} (${l.testName})`,
          patientId: l.patientId,
          orderId: l.orderId,
          date: l.orderedAtStr.split(' ')[0],
          department: l.department,
          description: `Lab test '${l.testName}' (${l.priority}) ordered at ${l.orderedAtStr} has NO result timestamp (pending result).`,
          sourceA: { name: 'Lab Order Log', value: `Ordered: ${l.orderedAtStr}, Priority: ${l.priority}` },
          sourceB: { name: 'Lab Result Feed', value: 'Null / Un-resulted' },
          ruleApplied: 'Flag as pending result. Exclude from completed TAT metrics; track under Active Bottlenecks.',
          resolutionStatus: 'ACTIVE',
          suggestedAction: 'Escalate to Pathology duty manager to prioritize result release.'
        });
      });

      // 4. Lab Invalid Timestamps
      this.normalizedLab.filter(l => l.isInvalidTime).forEach(l => {
        this.conflicts.push({
          conflictId: `CONF-TIME-${conflictCounter++}`,
          type: 'INVALID_TIMESTAMP',
          severity: 'CRITICAL',
          entity: `Order: ${l.orderId}`,
          patientId: l.patientId,
          orderId: l.orderId,
          date: l.orderedAtStr.split(' ')[0],
          department: l.department,
          description: `Negative turnaround time: Resulted at ${l.resultedAtStr} before Ordered at ${l.orderedAtStr}.`,
          sourceA: { name: 'Ordered Timestamp', value: l.orderedAtStr },
          sourceB: { name: 'Resulted Timestamp', value: l.resultedAtStr },
          ruleApplied: 'Quarantine invalid timestamp from TAT aggregates. Flag for laboratory LIS clock sync audit.',
          resolutionStatus: 'ACTIVE',
          suggestedAction: 'Audit laboratory middleware instrument timestamps.'
        });
      });

      // 5. Bed Occupancy vs HIS Inpatient Variances & Missing Dates
      this.generateDateList();
      const bedMap = new Map();
      this.normalizedBed.forEach(b => {
        if (b.date) {
          bedMap.set(`${b.date}|${b.ward}`, b);
        }
      });

      // Check each day and ward
      this.allDates.forEach(dateStr => {
        const snapshotTime = new Date(`${dateStr}T08:00:00Z`);

        // Calculate HIS active patients at snapshot time
        const hisActiveWards = {};
        Object.keys(WARD_CAPACITIES).forEach(w => hisActiveWards[w] = 0);

        this.normalizedHIS.forEach(h => {
          if (h.admissionDate && h.admissionDate <= snapshotTime) {
            if (!h.dischargeDate || h.dischargeDate > snapshotTime) {
              if (hisActiveWards[h.ward] !== undefined) {
                hisActiveWards[h.ward]++;
              }
            }
          }
        });

        // Check each ward for this date
        Object.keys(WARD_CAPACITIES).forEach(ward => {
          const key = `${dateStr}|${ward}`;
          const bedRecord = bedMap.get(key);
          const hisCount = hisActiveWards[ward] || 0;

          if (!bedRecord) {
            // Missing manual bed sheet for this date
            this.conflicts.push({
              conflictId: `CONF-BED-MISS-${conflictCounter++}`,
              type: 'MISSING_DATA',
              severity: 'MEDIUM',
              entity: `${ward} on ${dateStr}`,
              date: dateStr,
              ward: ward,
              description: `No manual bed occupancy sheet submitted for ${ward} on ${dateStr}.`,
              sourceA: { name: 'HIS Active Inpatients', value: `${hisCount} patients` },
              sourceB: { name: 'Manual Bed Sheet', value: 'MISSING / NOT SUBMITTED' },
              ruleApplied: 'HIS authoritative count substituted with reduced confidence rating (60%).',
              resolutionStatus: 'ACTIVE',
              suggestedAction: 'Request nursing station supervisor to backfill paper handover sheet.'
            });
          } else {
            const manualCount = bedRecord.occupied;
            const variance = manualCount - hisCount;

            if (variance !== 0) {
              this.conflicts.push({
                conflictId: `CONF-BED-VAR-${conflictCounter++}`,
                type: 'SOURCE_CONFLICT',
                severity: Math.abs(variance) >= 3 ? 'HIGH' : 'MEDIUM',
                entity: `${ward} on ${dateStr}`,
                date: dateStr,
                ward: ward,
                variance: variance,
                description: `Discrepancy of ${variance > 0 ? '+' + variance : variance} beds: Manual sheet reported ${manualCount} occupied, but HIS registered ${hisCount} active inpatients.`,
                sourceA: { name: 'HIS Inpatient System', value: `${hisCount} beds occupied` },
                sourceB: { name: 'Manual Bed Sheet', value: `${manualCount} beds occupied (${bedRecord.remarks || 'No remarks'})` },
                ruleApplied: 'HIS used as operational source of truth; manual sheet treated as physical verification audit.',
                resolutionStatus: 'ACTIVE',
                remarks: bedRecord.remarks,
                suggestedAction: bedRecord.remarks ? `Explained by nursing note: "${bedRecord.remarks}"` : 'Verify physical bed count with nursing station.'
              });
            }

            // Check if Available calculation was missing in manual sheet
            if (bedRecord.isAvailableMissing) {
              this.conflicts.push({
                conflictId: `CONF-BED-AVAIL-${conflictCounter++}`,
                type: 'MISSING_DATA',
                severity: 'LOW',
                entity: `${ward} on ${dateStr}`,
                date: dateStr,
                ward: ward,
                description: `Manual bed sheet omitted the 'Available' column calculation for ${ward} on ${dateStr}.`,
                sourceA: { name: 'Raw Manual Cell', value: 'BLANK' },
                sourceB: { name: 'Derived Capacity', value: `${bedRecord.totalBeds} - ${bedRecord.occupied} = ${bedRecord.available}` },
                ruleApplied: 'Automatically calculated as (Total Beds - Occupied Beds).',
                resolutionStatus: 'AUTO_RESOLVED',
                suggestedAction: 'Auto-computed by Truth Layer.'
              });
            }
          }
        });
      });
    }

    /**
     * Generate continuous list of dates in July 2026
     */
    generateDateList() {
      this.allDates = [];
      for (let i = 1; i <= 30; i++) {
        const dayStr = String(i).padStart(2, '0');
        this.allDates.push(`2026-07-${dayStr}`);
      }
    }

    /**
     * Get Reconciled Hospital State for a given Date and Snapshot Time (default 08:00 AM)
     */
    getOperationalSnapshot(dateStr, timeStr = '08:00:00') {
      const targetDate = dateStr || '2026-07-01';
      const snapshotTime = new Date(`${targetDate}T${timeStr}Z`);

      // 1. HIS Active Inpatients at this exact snapshot
      const activePatients = [];
      const wardCountsHIS = {};
      const deptCountsHIS = {};
      Object.keys(WARD_CAPACITIES).forEach(w => wardCountsHIS[w] = 0);

      this.normalizedHIS.forEach(h => {
        if (h.admissionDate && h.admissionDate <= snapshotTime) {
          if (!h.dischargeDate || h.dischargeDate > snapshotTime) {
            activePatients.push(h);
            if (wardCountsHIS[h.ward] !== undefined) {
              wardCountsHIS[h.ward]++;
            } else {
              wardCountsHIS[h.ward] = 1;
            }
            deptCountsHIS[h.department] = (deptCountsHIS[h.department] || 0) + 1;
          }
        }
      });

      // 2. Bed Sheet Occupancies for this date
      const wardCountsBed = {};
      const wardRemarks = {};
      const bedRecords = this.normalizedBed.filter(b => b.date === targetDate);
      const isBedSheetMissingToday = bedRecords.length === 0;

      bedRecords.forEach(b => {
        wardCountsBed[b.ward] = b.occupied;
        wardRemarks[b.ward] = b.remarks;
      });

      // 3. Build Ward Reconciled Breakdown
      const wardBreakdown = [];
      let totalHISOccupied = 0;
      let totalBedOccupied = 0;
      let totalReconciledOccupied = 0;
      let totalHospitalCapacity = TOTAL_HOSPITAL_BEDS;

      Object.keys(WARD_CAPACITIES).forEach(ward => {
        const capacity = WARD_CAPACITIES[ward];
        const hisCount = wardCountsHIS[ward] || 0;
        const bedCount = wardCountsBed[ward] !== undefined ? wardCountsBed[ward] : null;
        const remarks = wardRemarks[ward] || null;

        totalHISOccupied += hisCount;
        if (bedCount !== null) totalBedOccupied += bedCount;

        // Reconciliation rule: HIS is primary operational source of truth
        const reconciledCount = hisCount;
        totalReconciledOccupied += reconciledCount;

        const available = Math.max(0, capacity - reconciledCount);
        const occupancyPct = Math.round((reconciledCount / capacity) * 100);

        let variance = null;
        let matchStatus = 'RECONCILED';
        let confidenceRating = 'HIGH CONFIDENCE';
        let confidenceScore = 96;

        if (bedCount === null) {
          matchStatus = 'MISSING_DATA';
          confidenceRating = 'LOW CONFIDENCE';
          confidenceScore = 60;
        } else {
          variance = bedCount - hisCount;
          if (variance !== 0) {
            matchStatus = 'SOURCE_CONFLICT';
            if (remarks && (remarks.includes('day-care') || remarks.includes('paperwork'))) {
              confidenceRating = 'MEDIUM CONFIDENCE';
              confidenceScore = 84;
            } else if (remarks && remarks.includes('system was down')) {
              confidenceRating = 'LOW CONFIDENCE';
              confidenceScore = 55;
            } else {
              confidenceRating = 'MEDIUM CONFIDENCE';
              confidenceScore = 78;
            }
          }
        }

        // Overcrowding warning
        const isOverCapacity = reconciledCount > capacity;
        const isCritical = occupancyPct >= 95;

        wardBreakdown.push({
          ward: ward,
          capacity: capacity,
          hisOccupied: hisCount,
          bedOccupied: bedCount,
          reconciledOccupied: reconciledCount,
          availableBeds: available,
          occupancyPct: occupancyPct,
          variance: variance,
          matchStatus: matchStatus,
          confidenceRating: confidenceRating,
          confidenceScore: confidenceScore,
          remarks: remarks,
          isOverCapacity: isOverCapacity,
          isCritical: isCritical
        });
      });

      // 4. Lab Performance for this date
      const labsForDate = this.normalizedLab.filter(l => {
        return l.orderedAt && this.formatDate(l.orderedAt) === targetDate;
      });

      const statLabs = labsForDate.filter(l => l.priority === 'STAT');
      const urgentLabs = labsForDate.filter(l => l.priority === 'URGENT');
      const routineLabs = labsForDate.filter(l => l.priority === 'ROUTINE');
      const pendingLabs = labsForDate.filter(l => l.isPending);

      const calcAvgTat = (list) => {
        const completed = list.filter(l => l.tatMinutes !== null && l.tatMinutes >= 0);
        if (completed.length === 0) return 0;
        const sum = completed.reduce((a, b) => a + b.tatMinutes, 0);
        return Math.round(sum / completed.length);
      };

      const avgStatTat = calcAvgTat(statLabs);
      const avgUrgentTat = calcAvgTat(urgentLabs);
      const avgRoutineTat = calcAvgTat(routineLabs);
      const avgOverallTat = calcAvgTat(labsForDate);

      // 5. Global Confidence Assessment
      const totalAvailable = Math.max(0, totalHospitalCapacity - totalReconciledOccupied);
      const overallOccupancyPct = Math.round((totalReconciledOccupied / totalHospitalCapacity) * 100);

      // Hospital Global Confidence Score
      let hospitalConfidenceScore = 92;
      if (isBedSheetMissingToday) hospitalConfidenceScore -= 25;
      const conflictsToday = this.conflicts.filter(c => c.date === targetDate);
      hospitalConfidenceScore -= Math.min(30, conflictsToday.length * 3);
      hospitalConfidenceScore = Math.max(40, Math.min(100, hospitalConfidenceScore));

      let hospitalConfidenceRating = 'HIGH CONFIDENCE';
      if (hospitalConfidenceScore < 65) hospitalConfidenceRating = 'CRITICAL VARIANCE';
      else if (hospitalConfidenceScore < 80) hospitalConfidenceRating = 'LOW CONFIDENCE';
      else if (hospitalConfidenceScore < 90) hospitalConfidenceRating = 'MEDIUM CONFIDENCE';

      return {
        date: targetDate,
        time: timeStr,
        snapshotTimestamp: snapshotTime,
        totalHospitalCapacity: totalHospitalCapacity,
        totalHISOccupied: totalHISOccupied,
        totalBedOccupied: isBedSheetMissingToday ? null : totalBedOccupied,
        totalReconciledOccupied: totalReconciledOccupied,
        totalAvailableBeds: totalAvailable,
        overallOccupancyPct: overallOccupancyPct,
        hospitalConfidenceScore: hospitalConfidenceScore,
        hospitalConfidenceRating: hospitalConfidenceRating,
        isBedSheetMissingToday: isBedSheetMissingToday,
        activeInpatientsList: activePatients,
        wardBreakdown: wardBreakdown,
        deptCountsHIS: deptCountsHIS,
        labMetrics: {
          totalOrdersToday: labsForDate.length,
          statOrdersCount: statLabs.length,
          avgStatTatMinutes: avgStatTat,
          avgStatTatHours: (avgStatTat / 60).toFixed(1),
          avgUrgentTatMinutes: avgUrgentTat,
          avgRoutineTatMinutes: avgRoutineTat,
          avgOverallTatMinutes: avgOverallTat,
          pendingOrdersCount: pendingLabs.length,
          breachedStatCount: statLabs.filter(l => l.isBreached).length,
          statSlaCompliancePct: statLabs.length ? Math.round(((statLabs.length - statLabs.filter(l => l.isBreached).length) / statLabs.length) * 100) : 100
        },
        conflictsToday: conflictsToday
      };
    }

    /**
     * Get Complete Monthly Statistics & Hospital Intelligence
     */
    getMonthlyInsights() {
      const totalHIS = this.normalizedHIS.length;
      const uniqueHIS = new Set(this.normalizedHIS.map(h => h.patientId)).size;
      const totalLab = this.normalizedLab.length;
      const totalBedRows = this.normalizedBed.length;
      const totalBedDates = new Set(this.normalizedBed.map(b => b.date)).size;

      // Lab Stats Overall
      const statLabs = this.normalizedLab.filter(l => l.priority === 'STAT');
      const urgentLabs = this.normalizedLab.filter(l => l.priority === 'URGENT');
      const routineLabs = this.normalizedLab.filter(l => l.priority === 'ROUTINE');
      const pendingLabs = this.normalizedLab.filter(l => l.isPending);

      const calcStats = (list) => {
        const completed = list.filter(l => l.tatMinutes !== null && l.tatMinutes >= 0);
        if (completed.length === 0) return { count: list.length, completedCount: 0, mean: 0, meanHours: '0.0', median: 0, medianHours: '0.0', min: 0, max: 0, breaches: 0, breachPct: 0 };
        const sorted = [...completed].sort((a, b) => a.tatMinutes - b.tatMinutes);
        const sum = sorted.reduce((a, b) => a + b.tatMinutes, 0);
        const mean = Math.round(sum / sorted.length);
        const median = sorted[Math.floor(sorted.length / 2)].tatMinutes;
        const breaches = list.filter(l => l.isBreached).length;
        return {
          count: list.length,
          completedCount: completed.length,
          mean: mean,
          meanHours: (mean / 60).toFixed(1),
          median: median,
          medianHours: (median / 60).toFixed(1),
          min: sorted[0].tatMinutes,
          max: sorted[sorted.length - 1].tatMinutes,
          breaches: breaches,
          breachPct: Math.round((breaches / list.length) * 100)
        };
      };

      const statStats = calcStats(statLabs);
      const urgentStats = calcStats(urgentLabs);
      const routineStats = calcStats(routineLabs);

      // Orphan Lab Orders
      const orphanLabOrders = this.conflicts.filter(c => c.type === 'IDENTITY_CONFLICT' && c.orderId);
      const duplicateHIS = this.conflicts.filter(c => c.type === 'IDENTITY_CONFLICT' && !c.orderId);
      const bedVariances = this.conflicts.filter(c => c.type === 'SOURCE_CONFLICT');

      return {
        totalHISRecords: totalHIS,
        uniqueHISPatients: uniqueHIS,
        totalLabOrders: totalLab,
        totalBedRows: totalBedRows,
        recordedBedDates: totalBedDates,
        missingBedDatesCount: 30 - totalBedDates,
        statStats: statStats,
        urgentStats: urgentStats,
        routineStats: routineStats,
        pendingLabCount: pendingLabs.length,
        orphanLabCount: orphanLabOrders.length,
        duplicateHISCount: duplicateHIS.length,
        bedVariancesCount: bedVariances.length,
        totalConflicts: this.conflicts.length,
        totalHospitalCapacity: TOTAL_HOSPITAL_BEDS
      };
    }

    /**
     * Resolve a Conflict with Human Override & Audit Trail
     */
    resolveConflict(conflictId, resolutionChoice, note = '', userName = 'Operations Lead') {
      const conflict = this.conflicts.find(c => c.conflictId === conflictId);
      if (!conflict) return false;

      conflict.resolutionStatus = 'MANUALLY_RESOLVED';
      conflict.resolutionChoice = resolutionChoice;
      conflict.resolutionNote = note;
      conflict.resolvedBy = userName;
      conflict.resolvedAt = new Date().toISOString();

      this.overrides[conflictId] = {
        conflictId: conflictId,
        choice: resolutionChoice,
        note: note,
        userName: userName,
        timestamp: conflict.resolvedAt
      };

      this.auditLog.unshift({
        timestamp: new Date().toISOString(),
        conflictId: conflictId,
        entity: conflict.entity,
        type: conflict.type,
        action: `Resolved conflict as: "${resolutionChoice}"`,
        note: note,
        user: userName
      });

      return true;
    }
  }

  // Export globally
  window.OneTruthReconciliationEngine = OneTruthReconciliationEngine;
  window.WARD_CAPACITIES = WARD_CAPACITIES;
  window.TOTAL_HOSPITAL_BEDS = TOTAL_HOSPITAL_BEDS;

})(typeof window !== 'undefined' ? window : this);

