'use strict';

const CELLS = {
    Text: 'PrimaryText',
    Text1stRow: 'PrimaryText',
    Text1stCol: 'PrimaryText',
    Text2ndRow: 'FrequencyText',
    Text2ndCol: 'FrequencyText',
};

function active(rhmi) {
    return !!(rhmi && rhmi.getByName && rhmi.getByName('KIT_HMI_ID8'));
}

function cell(id8, component, name) {
    if (!id8 || !CELLS[name]) return name;
    const description = component && component._uiDescription;
    const row = description && description.rows && description.rows[0];
    return row && Object.prototype.hasOwnProperty.call(row, name) ? name : CELLS[name];
}

module.exports = { active, cell };
