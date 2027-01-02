/**
 * Google Apps Script nhận danh sách Tất niên Ecohome 2027 từ trang Quản trị
 * Hướng dẫn: Mở Google Sheet -> Tiện ích mở rộng -> Apps Script -> Dán code này -> Lưu
 * -> Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web (Web app)
 * -> Thực thi dưới danh nghĩa: Tôi | Quyền truy cập: Bất kỳ ai (Anyone) -> Sao chép URL dán vào mục Cài đặt Admin.
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var list = Array.isArray(data.participants) ? data.participants : [];

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = 'TatNien_2027';
    var sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
    sheet.clear();

    sheet.getRange('A1:K1').merge().setValue('DANH SÁCH THAM GIA TẤT NIÊN ECOHOME NHƠN BÌNH 2027')
      .setFontWeight('bold').setFontSize(13).setHorizontalAlignment('center')
      .setBackground('#8b1720').setFontColor('#ffe7a3');
    sheet.getRange('A2:K2').merge().setValue('Cập nhật từ Web Admin lúc: ' + (data.exported_at || Utilities.formatDate(new Date(), 'GMT+7', 'HH:mm dd/MM/yyyy')))
      .setFontStyle('italic').setHorizontalAlignment('center').setBackground('#fff8eb');

    var headers = ['STT', 'Mã căn hộ', 'Họ tên đại diện', 'SĐT', 'Người lớn', 'Trẻ em', 'Tổng người', 'Số tiền (VNĐ)', 'Ngày giờ chuyển khoản', 'Trạng thái', 'Ghi chú'];
    sheet.getRange(3, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#f6e4c1').setFontColor('#5a191f');

    if (list.length > 0) {
      var rows = list.map(function(p, idx) {
        return [
          idx + 1,
          p.apartment_code || '',
          p.full_name || '',
          p.phone ? "'" + p.phone : '',
          Number(p.adults) || 0,
          Number(p.children) || 0,
          Number(p.attendees) || 0,
          Number(p.amount) || 0,
          p.paid_at || '',
          p.status || 'Đã đóng',
          p.note || ''
        ];
      });
      sheet.getRange(4, 1, rows.length, headers.length).setValues(rows);
      sheet.getRange(4, 8, rows.length, 1).setNumberFormat('#,##0');

      var sumRow = 4 + rows.length;
      sheet.getRange(sumRow, 1, 1, 4).merge().setValue('TỔNG CỘNG (' + rows.length + ' căn hộ)');
      sheet.getRange(sumRow, 5).setFormula('=SUM(E4:E' + (sumRow - 1) + ')');
      sheet.getRange(sumRow, 6).setFormula('=SUM(F4:F' + (sumRow - 1) + ')');
      sheet.getRange(sumRow, 7).setFormula('=SUM(G4:G' + (sumRow - 1) + ')');
      sheet.getRange(sumRow, 8).setFormula('=SUM(H4:H' + (sumRow - 1) + ')').setNumberFormat('#,##0');
      sheet.getRange(sumRow, 1, 1, headers.length).setFontWeight('bold').setBackground('#dff4e8');
    }

    sheet.autoResizeColumns(1, headers.length);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, count: list.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput('TatNien 2027 Google Sheets Webhook is running.');
}
