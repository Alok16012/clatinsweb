import { NextRequest, NextResponse } from 'next/server';
import { denied } from '@/lib/auth';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

async function tableExists(table: string): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin().from(table).select('*').limit(1);
    // If error code is 42P01 (undefined_table) or schema cache miss → doesn't exist
    if (error && (error.code === '42P01' || error.message.includes('schema cache'))) return false;
    return true;
  } catch {
    return false;
  }
}

async function columnExists(table: string, column: string): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin().from(table).select(column).limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const no = await denied(req);
  if (no) return no;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ supabase: false, tables: {} });
  }

  const [blogs, courses, batches, categories, invoices, leadStatus, quotations, activities, settings, invoiceGst, blogApiLog, team, attendance, money, entries, activityNames, studentBatches, students, studentAttendance, tests, marks, installments, leadForms, leadDetails, leadSharing, roles, roleOnMember, lmsLeads, batchShifts, studentShift, markShift, testTimes, payModes, classCount, advanceCut] = await Promise.all([
    tableExists('blogs'),
    tableExists('courses'),
    tableExists('batches'),
    tableExists('blog_categories'),
    tableExists('invoices'),
    columnExists('leads', 'status'),
    tableExists('quotations'),
    tableExists('crm_activities'),
    tableExists('crm_settings'),
    columnExists('invoices', 'receipt_seq'),
    tableExists('blog_api_log'),
    tableExists('team_members'),
    tableExists('staff_attendance'),
    tableExists('money_accounts'),
    tableExists('account_entries'),
    columnExists('crm_activities', 'by_name'),
    tableExists('student_batches'),
    tableExists('offline_students'),
    tableExists('student_attendance'),
    tableExists('offline_tests'),
    tableExists('test_marks'),
    columnExists('invoices', 'installments'),
    tableExists('lead_forms'),
    columnExists('leads', 'details'),
    columnExists('team_members', 'takes_leads'),
    tableExists('crm_roles'),
    columnExists('team_members', 'role_id'),
    tableExists('lms_leads'),
    columnExists('student_batches', 'shifts'),
    columnExists('offline_students', 'shift'),
    columnExists('student_attendance', 'shift'),
    columnExists('offline_tests', 'end_time'),
    columnExists('team_members', 'rate_offline'),
    columnExists('staff_attendance', 'classes'),
    columnExists('account_entries', 'advance_cut'),
  ]);

  return NextResponse.json({
    supabase: true,
    tables: { blogs, courses, batches, blog_categories: categories, invoices, lead_pipeline: leadStatus, invoice_gst_and_receipts: invoiceGst, quotations, crm_activities: activities, crm_settings: settings, blog_api_log: blogApiLog, team_members: team, staff_attendance: attendance, money_accounts: money, account_entries: entries, activity_names: activityNames, student_batches: studentBatches, offline_students: students, student_attendance: studentAttendance, offline_tests: tests, test_marks: marks, fee_instalments: installments, lead_forms: leadForms, lead_details: leadDetails, lead_sharing: leadSharing, crm_roles: roles, role_on_member: roleOnMember, lms_leads: lmsLeads, batch_shifts: batchShifts, student_shift: studentShift, attendance_shift: markShift, test_details: testTimes, pay_modes: payModes, offline_classes: classCount, salary_advance: advanceCut },
  });
}
