import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalHealthCpts,
  getLocalHealthNetwork,
  getLocalMachineCpts,
  getLocalMachineNetwork,
  runLocalHealthInference,
  runLocalHealthWhatIf,
  runLocalMachineInference,
} from './bayesianEngine';

test('Health and Machine CPTs sum strictly to 1.0 across all conditional rows', () => {
  const health = getLocalHealthCpts();
  assert.equal(health.validated, true);
  assert.equal(health.cpts.length, 8);
  for (const table of health.cpts) {
    assert.equal(table.is_valid, true, `Health CPT ${table.variable} invalid`);
    for (const row of table.rows) {
      assert.ok(
        Math.abs(row.row_sum - 1) < 1e-4,
        `Health CPT ${table.variable} row sum ${row.row_sum} != 1`
      );
    }
  }

  const machine = getLocalMachineCpts();
  assert.equal(machine.validated, true);
  assert.equal(machine.cpts.length, 6);
  for (const table of machine.cpts) {
    assert.equal(table.is_valid, true, `Machine CPT ${table.variable} invalid`);
    for (const row of table.rows) {
      assert.ok(
        Math.abs(row.row_sum - 1) < 1e-4,
        `Machine CPT ${table.variable} row sum ${row.row_sum} != 1`
      );
    }
  }
});

test('DAG structure matches specified 8-node Health and 6-node Machine networks', () => {
  const hNet = getLocalHealthNetwork();
  assert.equal(hNet.is_valid_dag, true);
  assert.equal(hNet.nodes.length, 8);
  assert.equal(hNet.edges.length, 8);

  const mNet = getLocalMachineNetwork();
  assert.equal(mNet.is_valid_dag, true);
  assert.equal(mNet.nodes.length, 6);
  assert.equal(mNet.edges.length, 8);
});

test('Health Variable Elimination computes valid posteriors summing to 100%', () => {
  const highProfile = runLocalHealthInference({
    Age: 'Above 60',
    Smoking: 'Yes',
    Exercise: 'Rarely',
    BloodPressure: 'High',
    Cholesterol: 'High',
    FamilyHistory: 'Yes',
    ChestPain: 'Yes',
  });

  assert.ok(
    Math.abs(highProfile.high_risk_probability + highProfile.low_risk_probability - 100) < 0.01
  );
  assert.ok(highProfile.high_risk_probability > 80);
  assert.equal(highProfile.risk_classification, 'High Risk');

  const lowProfile = runLocalHealthInference({
    Age: 'Below 30',
    Smoking: 'No',
    Exercise: 'Regular',
    BloodPressure: 'Normal',
    Cholesterol: 'Normal',
    FamilyHistory: 'No',
    ChestPain: 'No',
  });
  assert.ok(
    Math.abs(lowProfile.high_risk_probability + lowProfile.low_risk_probability - 100) < 0.01
  );
  assert.ok(lowProfile.high_risk_probability < 10);
  assert.equal(lowProfile.risk_classification, 'Low Risk');
});

test('Markov blanket d-separation and upstream Smoking propagation behave mathematically', () => {
  // When BloodPressure & Cholesterol are unobserved, Smoking propagates downstream
  const smokeNo = runLocalHealthInference(
    { Age: '46-60', Smoking: 'No', Exercise: 'Moderate', FamilyHistory: 'No', ChestPain: 'No' },
    false
  );
  const smokeYes = runLocalHealthInference(
    { Age: '46-60', Smoking: 'Yes', Exercise: 'Moderate', FamilyHistory: 'No', ChestPain: 'No' },
    false
  );
  assert.ok(smokeYes.high_risk_probability > smokeNo.high_risk_probability);
});

test('What-If analysis computes signed posterior differences', () => {
  const res = runLocalHealthWhatIf(
    {
      Age: '46-60',
      Smoking: 'Yes',
      Exercise: 'Rarely',
      BloodPressure: 'High',
      Cholesterol: 'High',
      FamilyHistory: 'No',
      ChestPain: 'No',
    },
    {
      Age: '46-60',
      Smoking: 'No',
      Exercise: 'Regular',
      BloodPressure: 'Normal',
      Cholesterol: 'Normal',
      FamilyHistory: 'No',
      ChestPain: 'No',
    }
  );
  assert.ok(res.probability_difference < -20);
  assert.equal(res.changed_variables.length, 4);
});

test('Machine Failure inference and input validation work properly', () => {
  const res = runLocalMachineInference({
    Temperature: 'High',
    Vibration: 'High',
    Pressure: 'High',
    MachineLoad: 'High',
    MachineAge: 'Old',
  });
  assert.ok(Math.abs(res.high_risk_probability + res.low_risk_probability - 100) < 0.01);
  assert.ok(res.high_risk_probability > 80);
  assert.ok((res.recommendations?.length ?? 0) > 0);

  assert.throws(() =>
    runLocalMachineInference({
      Temperature: 'InvalidState',
      Vibration: 'Normal',
      Pressure: 'Normal',
      MachineLoad: 'Low',
      MachineAge: 'New',
    })
  );
});
