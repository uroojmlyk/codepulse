import { store, logActivity } from '../config/store.js';

async function getPrimaryBankSnapshot() {
  const banks = await store.find('banksettings');
  const bank = banks[0];
  if (!bank) return null;
  return {
    bankName: bank.bankName,
    accountTitle: bank.accountTitle,
    accountNumber: bank.accountNumber,
    iban: bank.iban,
    swiftCode: bank.swiftCode,
    branchAddress: bank.branchAddress,
    currency: bank.currency,
    paymentInstructions: bank.paymentInstructions,
  };
}

function makeInvoiceNumber() {
  const year = new Date().getFullYear();
  const code = Math.floor(1000 + Math.random() * 9000);
  return `CP-${year}-${code}`;
}

function addDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function autoCreateInvoiceForMilestone(task, actor) {
  if (!task || task.status !== 'Done' || task.isMilestone === false) return null;

  const existing = await store.findOne('invoices', {
    projectId: task.projectId,
    taskId: task._id,
    triggerType: 'Milestone Completed',
  });
  if (existing) return existing;

  const project = await store.findById('projects', task.projectId);
  if (!project) return null;

  const projectTasks = await store.find('tasks', { projectId: project._id });
  const totalEstHours = projectTasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
  const budget = Number(project.budget) || 0;

  let amount = Number(task.milestoneAmount) || 0;
  if (amount <= 0 && budget > 0) {
    if (totalEstHours > 0 && Number(task.estimatedHours) > 0) {
      amount = Math.round((budget * Number(task.estimatedHours)) / totalEstHours);
    } else {
      amount = Math.round(budget / Math.max(projectTasks.length, 1));
    }
  }
  if (amount <= 0) amount = 500;

  let devShare = Number(task.devMilestoneAmount) || 0;
  if (devShare <= 0 && Number(project.developerBudget) > 0) {
    devShare = Math.round(Number(project.developerBudget) / Math.max(projectTasks.length, 1));
  }
  let pmShare = Number(task.pmMilestoneAmount) || 0;
  if (pmShare <= 0 && Number(project.pmBudget) > 0) {
    pmShare = Math.round(Number(project.pmBudget) / Math.max(projectTasks.length, 1));
  }
  const ownerRevenue = Math.max(amount - devShare - pmShare, 0);

  const [devUser, pmUser] = await Promise.all([
    task.assigneeId ? store.findById('users', task.assigneeId) : null,
    project.pmId ? store.findById('users', project.pmId) : null,
  ]);

  const bankSnapshot = await getPrimaryBankSnapshot();

  const invoice = await store.create('invoices', {
    invoiceCategory: 'client',
    invoiceNumber: makeInvoiceNumber(),
    projectId: project._id,
    projectTitle: project.title,
    taskId: task._id,
    milestoneTitle: task.title,
    clientName: project.clientName,
    clientEmail: project.clientEmail || '',
    amount,
    devShare,
    pmShare,
    ownerRevenue,
    assignedDevId: devUser?._id || task.assigneeId || '',
    assignedDevName: devUser?.name || '',
    assignedPmId: pmUser?._id || project.pmId || '',
    assignedPmName: pmUser?.name || '',
    devPayoutSent: false,
    pmPayoutSent: false,
    commitmentNote: `Milestone #${task.milestoneOrder || 1} completed ("${task.title}"). Please approve and clear $${amount.toLocaleString()} payment to unlock the next milestone.`,
    triggerType: 'Milestone Completed',
    status: 'Unpaid',
    paymentMethod: '',
    paymentReference: '',
    paymentProofNote: '',
    paidAt: '',
    dueDate: addDaysISO(7),
    bankSnapshot,
  });

  await store.updateById('tasks', task._id, {
    clientApprovalStatus: 'Sent to Client',
  });

  await logActivity({
    actorName: actor?.name || 'Billing Engine',
    actorRole: actor?.role || 'system',
    action: 'Auto-Generated Milestone Invoice',
    entityType: 'invoice',
    entityTitle: `${invoice.invoiceNumber} • $${invoice.amount.toLocaleString()}`,
    details: `${project.title} — ${task.title}`,
  });

  return invoice;
}

export async function autoCreateInvoiceForProject(project, actor) {
  if (!project || project.status !== 'Completed') return null;

  const existing = await store.findOne('invoices', {
    projectId: project._id,
    triggerType: 'Project Completed',
  });
  if (existing) return existing;

  const projectInvoices = await store.find('invoices', { projectId: project._id });
  const alreadyBilled = projectInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const budget = Number(project.budget) || 0;
  const remaining = Math.max(budget - alreadyBilled, 0);
  const amount = alreadyBilled === 0 ? budget : remaining;

  if (amount <= 0) return null;

  const bankSnapshot = await getPrimaryBankSnapshot();
  const ratio = budget > 0 ? amount / budget : 1;
  const devShare = Math.round((Number(project.developerBudget) || 0) * ratio);
  const pmShare = Math.round((Number(project.pmBudget) || 0) * ratio);
  const ownerRevenue = Math.max(amount - devShare - pmShare, 0);
  const pmUser = project.pmId ? await store.findById('users', project.pmId) : null;
  const firstDevId = (project.assignedDevs || [])[0] || '';
  const devUser = firstDevId ? await store.findById('users', firstDevId) : null;

  const invoice = await store.create('invoices', {
    invoiceCategory: 'client',
    invoiceNumber: makeInvoiceNumber(),
    projectId: project._id,
    projectTitle: project.title,
    taskId: '',
    milestoneTitle: 'Final Project Completion',
    clientName: project.clientName,
    clientEmail: project.clientEmail || '',
    amount,
    devShare,
    pmShare,
    ownerRevenue,
    assignedDevId: devUser?._id || firstDevId,
    assignedDevName: devUser?.name || '',
    assignedPmId: pmUser?._id || project.pmId || '',
    assignedPmName: pmUser?.name || '',
    devPayoutSent: false,
    pmPayoutSent: false,
    commitmentNote: `Auto-generated final settlement invoice upon project completion per $${budget.toLocaleString()} commitment.`,
    triggerType: 'Project Completed',
    status: 'Unpaid',
    paymentMethod: '',
    paymentReference: '',
    paymentProofNote: '',
    paidAt: '',
    dueDate: addDaysISO(7),
    bankSnapshot,
  });

  await logActivity({
    actorName: actor?.name || 'Billing Engine',
    actorRole: actor?.role || 'system',
    action: 'Auto-Generated Project Completion Invoice',
    entityType: 'invoice',
    entityTitle: `${invoice.invoiceNumber} • $${invoice.amount.toLocaleString()}`,
    details: project.title,
  });

  return invoice;
}
