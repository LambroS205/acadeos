import path from "node:path";
import React from "react";
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { OrganizationBranding } from "@/lib/tenant";

const fontsDir = path.join(process.cwd(), "public", "fonts");
Font.register({
  family: "TinosVN",
  fonts: [
    { src: path.join(fontsDir, "Tinos-Regular.ttf"), fontWeight: "normal", fontStyle: "normal" },
    { src: path.join(fontsDir, "Tinos-Bold.ttf"), fontWeight: "bold", fontStyle: "normal" },
    { src: path.join(fontsDir, "Tinos-Italic.ttf"), fontWeight: "normal", fontStyle: "italic" },
  ],
});

const styles = StyleSheet.create({
  page: {
    fontFamily: "TinosVN",
    fontSize: 12,
    paddingTop: 42,
    paddingBottom: 46,
    paddingHorizontal: 52,
    color: "#0f172a",
    lineHeight: 1.5,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  headerLeft: {
    width: "48%",
    alignItems: "center",
    textAlign: "center",
  },
  headerRight: {
    width: "50%",
    alignItems: "center",
    textAlign: "center",
  },
  govText: {
    fontSize: 10,
    textTransform: "uppercase",
  },
  instText: {
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginTop: 2,
  },
  mottoTop: {
    fontSize: 10.5,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  mottoSub: {
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 2,
  },
  ruleLine: {
    width: 90,
    height: 1,
    backgroundColor: "#0f172a",
    marginTop: 4,
    marginBottom: 6,
  },
  docCodeText: {
    fontSize: 10.5,
    marginTop: 2,
  },
  dateItalic: {
    fontSize: 10.5,
    fontStyle: "italic",
    marginTop: 4,
  },
  titleBlock: {
    textAlign: "center",
    marginTop: 10,
    marginBottom: 18,
  },
  titleText: {
    fontSize: 15,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  subtitleText: {
    fontSize: 11,
    fontStyle: "italic",
    color: "#334155",
    marginTop: 3,
  },
  section: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 5,
  },
  infoLabel: {
    width: "34%",
    fontWeight: "bold",
  },
  infoValue: {
    width: "66%",
  },
  box: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    padding: 10,
    backgroundColor: "#f8fafc",
    marginTop: 6,
    marginBottom: 14,
  },
  boxTitle: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 4,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: 22,
  },
  qrBlock: {
    width: "46%",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    padding: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  qrImage: {
    width: 74,
    height: 74,
  },
  qrMeta: {
    flex: 1,
    fontSize: 9,
    lineHeight: 1.35,
  },
  signBlock: {
    width: "46%",
    textAlign: "center",
    alignItems: "center",
  },
  signTitle: {
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  signSub: {
    fontSize: 10,
    fontStyle: "italic",
    marginTop: 2,
  },
  signStamp: {
    marginTop: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: "#1d4ed8",
    borderRadius: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  signStampText: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#1d4ed8",
  },
  signerName: {
    fontSize: 11,
    fontWeight: "bold",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 52,
    right: 52,
    borderTopWidth: 0.75,
    borderTopColor: "#cbd5e1",
    paddingTop: 6,
    fontSize: 8.5,
    color: "#475569",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export interface AdministrativePdfProps {
  branding: OrganizationBranding;
  documentCode: string;
  requestCode: string;
  procedureName: string;
  studentName: string;
  studentCode: string;
  departmentName?: string | null;
  classCode?: string | null;
  issuedAt: Date;
  issuerName: string;
  formEntries: Array<{ label: string; value: string }>;
  qrDataUrl: string;
  verifyUrl: string;
}

export function AdministrativeDocumentPdf(props: AdministrativePdfProps) {
  const d = props.issuedAt;
  const dateVi = `Ngày ${String(d.getDate()).padStart(2, "0")} tháng ${String(
    d.getMonth() + 1
  ).padStart(2, "0")} năm ${d.getFullYear()}`;

  return (
    <Document
      title={`${props.procedureName} - ${props.documentCode}`}
      author={props.branding.institutionName}
    >
      <Page size="A4" style={styles.page}>
        {/* Header theo thể thức văn bản hành chính Việt Nam */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.govText}>{props.branding.governingBody}</Text>
            <Text style={styles.instText}>{props.branding.institutionName}</Text>
            <View style={styles.ruleLine} />
            <Text style={styles.docCodeText}>Số: {props.documentCode}</Text>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.mottoTop}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</Text>
            <Text style={styles.mottoSub}>Độc lập - Tự do - Hạnh phúc</Text>
            <View style={styles.ruleLine} />
            <Text style={styles.dateItalic}>{dateVi}</Text>
          </View>
        </View>

        {/* Tiêu đề văn bản */}
        <View style={styles.titleBlock}>
          <Text style={styles.titleText}>{props.procedureName}</Text>
          <Text style={styles.subtitleText}>
            (Mã hồ sơ một cửa: {props.requestCode})
          </Text>
        </View>

        {/* Nội dung xác nhận */}
        <View style={styles.section}>
          <Text style={{ marginBottom: 8 }}>
            {props.branding.institutionName} xác nhận thông tin sinh viên và nội dung giải quyết thủ tục hành chính như sau:
          </Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Họ và tên sinh viên:</Text>
            <Text style={[styles.infoValue, { fontWeight: "bold" }]}>
              {props.studentName}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã số sinh viên:</Text>
            <Text style={styles.infoValue}>{props.studentCode}</Text>
          </View>
          {props.departmentName ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Khoa / Đơn vị:</Text>
              <Text style={styles.infoValue}>{props.departmentName}</Text>
            </View>
          ) : null}
          {props.classCode ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Lớp hành chính:</Text>
              <Text style={styles.infoValue}>{props.classCode}</Text>
            </View>
          ) : null}
        </View>

        {props.formEntries.length > 0 ? (
          <View style={styles.box}>
            <Text style={styles.boxTitle}>Chi tiết nội dung đề nghị</Text>
            {props.formEntries.map((entry, idx) => (
              <View key={idx} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{entry.label}:</Text>
                <Text style={styles.infoValue}>{entry.value}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text>
          Văn bản này được phát hành điện tử trên hệ sinh thái AcadeOS và có giá trị đối chiếu trực tuyến bằng mã QR bên dưới.
        </Text>

        {/* Chữ ký & Mã QR xác thực */}
        <View style={styles.signatureRow}>
          <View style={styles.qrBlock}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={props.qrDataUrl} style={styles.qrImage} />
            <View style={styles.qrMeta}>
              <Text style={{ fontWeight: "bold", marginBottom: 2 }}>
                QUÉT MÃ QR XÁC THỰC
              </Text>
              <Text>Mã văn bản: {props.documentCode}</Text>
              <Text>Tra cứu công khai tại:</Text>
              <Text style={{ color: "#1d4ed8" }}>{props.verifyUrl}</Text>
            </View>
          </View>

          <View style={styles.signBlock}>
            <Text style={styles.signTitle}>ĐẠI DIỆN BỘ PHẬN MỘT CỬA</Text>
            <Text style={styles.signSub}>(Đã ký số & phát hành điện tử)</Text>
            <View style={[styles.signStamp, { borderColor: props.branding.primaryColor }]}>
              <Text style={[styles.signStampText, { color: props.branding.primaryColor }]}>
                XÁC THỰC ĐIỆN TỬ · {props.branding.shortName}
              </Text>
            </View>
            <Text style={styles.signerName}>{props.issuerName}</Text>
          </View>
        </View>

        {/* Chân trang */}
        <View style={styles.footer} fixed>
          <Text>{props.branding.pdfFooterText}</Text>
          <Text>{props.branding.website ?? props.branding.shortName}</Text>
        </View>
      </Page>
    </Document>
  );
}
export async function renderAdministrativePdfBuffer(props: AdministrativePdfProps): Promise<Buffer> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return renderToBuffer(React.createElement(AdministrativeDocumentPdf, props) as any);
}
