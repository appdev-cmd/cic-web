import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { normalizeSpreadsheetId } from '@/features/forms/server/validation/destination-schemas';
import { testGoogleSheetAccess } from '@/lib/integrations/google-sheets/client';
import { matchSheetHeadersToFields } from '@/lib/integrations/google-sheets/matcher';
import { getFormById } from '@/features/forms/server/queries';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'edit')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const rawSpreadsheetId = body?.spreadsheetId;
    const sheetName = body?.sheetName?.trim() || undefined;

    if (!rawSpreadsheetId || typeof rawSpreadsheetId !== 'string') {
      return NextResponse.json({ error: 'Spreadsheet URL hoặc ID không được để trống.' }, { status: 400 });
    }

    const spreadsheetId = normalizeSpreadsheetId(rawSpreadsheetId);
    if (!spreadsheetId) {
      return NextResponse.json({ error: 'Spreadsheet ID không hợp lệ.' }, { status: 400 });
    }

    const clientFields = Array.isArray(body?.fields) ? body.fields : null;

    // Test access and get headers
    const testResult = await testGoogleSheetAccess(spreadsheetId, sheetName);
    if (!testResult.success) {
      return NextResponse.json({ success: false, error: testResult.error }, { status: 200 });
    }

    // If headers exist, match with form fields
    let suggestedMapping: import('@/features/forms/types').GoogleSheetsColumnMapping[] = [];
    if (testResult.headers && testResult.headers.length > 0) {
      let fieldsToMatch = clientFields;
      if (!fieldsToMatch || fieldsToMatch.length === 0) {
        if (id && id !== 'new') {
          const form = await getFormById(id);
          if (form && form.fields) {
            fieldsToMatch = form.fields;
          }
        }
      }

      if (fieldsToMatch && fieldsToMatch.length > 0) {
        suggestedMapping = matchSheetHeadersToFields(testResult.headers, fieldsToMatch);
      } else {
        suggestedMapping = testResult.headers.map((h: string) => ({
          sheetHeader: h.trim(),
          sourceType: 'field' as const,
          sourceKey: '',
        }));
      }
    }

    return NextResponse.json({
      success: true,
      spreadsheetId,
      spreadsheetTitle: testResult.spreadsheetTitle,
      sheets: testResult.sheets || [],
      activeSheet: testResult.activeSheet,
      headers: testResult.headers || [],
      suggestedMapping,
    });
  } catch (err: unknown) {
    return createSafeErrorResponse(err, 'Lỗi kiểm tra kết nối Google Sheets.');
  }
}
