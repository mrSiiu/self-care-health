import type { StaticImageData } from "next/image";
import { images } from "@/assets/images";

export type BodyRegionId =
  | "dau"
  | "co"
  | "nguc"
  | "bung"
  | "tu-chi"
  | "da"
  | "toan-than";

export type SpecialtyId =
  | "ho-hap"
  | "tim-mach"
  | "tieu-hoa"
  | "co-xuong-khop"
  | "da-toc-mong"
  | "di-ung"
  | "tai-mui-hong"
  | "than-kinh"
  | "mat"
  | "rang-ham-mat"
  | "noi-tiet"
  | "than-tiet-nieu";

export interface HealthTopic {
  slug: string;
  name: string;
  regionId: BodyRegionId;
  specialtyId: SpecialtyId;
  summary: string;
  whenToSeeDoctor: string;
  pharmacistNote: string;
}

export interface BodyRegion {
  id: BodyRegionId;
  label: string;
  shortDesc: string;
  hotspot: { x: number; y: number };
  topics: HealthTopic[];
}

export interface SpecialtyItem {
  id: SpecialtyId;
  name: string;
  image: StaticImageData;
  desc: string;
}

export const SPECIALTIES: SpecialtyItem[] = [
  { id: "ho-hap", name: "Hô hấp", image: images.spec_respiratory, desc: "Chủ đề liên quan đường thở, ho, cảm cúm và viêm phế quản." },
  { id: "tim-mach", name: "Tim mạch", image: images.spec_cardio, desc: "Chủ đề theo dõi huyết áp, nhịp tim và phòng ngừa tim mạch." },
  { id: "tieu-hoa", name: "Tiêu hóa", image: images.spec_digestive, desc: "Chủ đề dạ dày, trào ngược, tiêu chảy và hệ tiêu hóa." },
  { id: "co-xuong-khop", name: "Cơ – Xương – Khớp", image: images.spec_musculo, desc: "Chủ đề đau mỏi cơ, khớp, thoái hóa và loãng xương." },
  { id: "da-toc-mong", name: "Da – Tóc – Móng", image: images.spec_derma, desc: "Chủ đề chăm sóc da, viêm da cơ địa, nấm da và dị ứng da." },
  { id: "di-ung", name: "Dị ứng", image: images.spec_allergy, desc: "Chủ đề mẩn ngứa, mày đay, viêm mũi dị ứng thời tiết." },
  { id: "tai-mui-hong", name: "Tai – Mũi – Họng", image: images.spec_ent, desc: "Chủ đề viêm họng, viêm xoang, viêm tai và khàn tiếng." },
  { id: "than-kinh", name: "Thần kinh – Giấc ngủ", image: images.spec_neuro, desc: "Chủ đề đau đầu, đau nửa đầu, mất ngủ và chóng mặt." },
  { id: "mat", name: "Mắt", image: images.spec_eye, desc: "Chủ đề mỏi mắt, khô mắt, viêm kết mạc và chăm sóc thị lực." },
  { id: "rang-ham-mat", name: "Răng – Hàm – Mặt", image: images.spec_dental, desc: "Chủ đề sâu răng, viêm nướu, nhiệt miệng và đau răng." },
  { id: "noi-tiet", name: "Nội tiết – Chuyển hóa", image: images.spec_endocrine, desc: "Chủ đề đường huyết, tuyến giáp, mỡ máu và chuyển hóa." },
  { id: "than-tiet-nieu", name: "Thận – Tiết niệu", image: images.spec_kidney, desc: "Chủ đề nhiễm khuẩn tiết niệu, sỏi thận và theo dõi nước tiểu." },
];

const t = (
  slug: string,
  name: string,
  regionId: BodyRegionId,
  specialtyId: SpecialtyId,
  summary: string,
  whenToSeeDoctor: string,
  pharmacistNote: string,
): HealthTopic => ({
  slug,
  name,
  regionId,
  specialtyId,
  summary,
  whenToSeeDoctor,
  pharmacistNote,
});

export const BODY_REGIONS: BodyRegion[] = [
  {
    id: "dau",
    label: "Đầu",
    shortDesc: "Thần kinh, giấc ngủ, mắt, mũi, răng miệng",
    hotspot: { x: 50, y: 11 },
    topics: [
      t("dau-dau-cang-thang", "Đau đầu do căng thẳng", "dau", "than-kinh",
        "Cảm giác căng tức hai bên thái dương hoặc vùng gáy, thường gặp khi thiếu ngủ, stress hoặc nhìn màn hình lâu.",
        "Đau đầu khởi phát đột ngột dữ dội, kèm sốt cao, cứng cổ, mờ mắt, yếu tay chân hoặc nôn nhiều.",
        "Chuẩn bị thông tin về thời điểm khởi phát, tần suất và các thuốc giảm đau đã dùng khi trao đổi với dược sĩ."),
      t("dau-nua-dau", "Đau nửa đầu", "dau", "than-kinh",
        "Cơn đau nhói thường ở một bên đầu, có thể đi kèm nhạy cảm với ánh sáng hoặc tiếng ồn.",
        "Cơn đau tăng dần tần suất, thay đổi tính chất khác thường hoặc kèm rối loạn thị giác/nói khó.",
        "Ghi lại nhật ký cơn đau và các thuốc đang sử dụng để bác sĩ hoặc dược sĩ rà soát tương tác."),
      t("chong-mat-roi-loan-tien-dinh", "Chóng mặt & mất thăng bằng", "dau", "than-kinh",
        "Cảm giác quay cuồng, choáng váng khi thay đổi tư thế hoặc khi mệt mỏi, thiếu nước.",
        "Chóng mặt kèm ngất, đau ngực, nói ngọng, méo miệng hoặc tê yếu một bên cơ thể.",
        "Không tự ý dùng thuốc an thần hay thuốc chống chóng mặt kéo dài khi chưa có tư vấn chuyên môn."),
      t("mat-ngu-kho-vao-giac", "Mất ngủ & khó vào giấc", "dau", "than-kinh",
        "Tình trạng khó đi vào giấc ngủ, ngủ chập chờn hoặc tỉnh dậy sớm kéo dài nhiều ngày.",
        "Mất ngủ kéo dài trên 2 tuần ảnh hưởng sinh hoạt, học tập hoặc kèm lo âu/trầm cảm.",
        "Chia sẻ thói quen sinh hoạt và mọi sản phẩm hỗ trợ giấc ngủ đang dùng để dược sĩ kiểm tra trùng lặp."),
      t("viem-xoang-cap", "Viêm xoang & nghẹt mũi", "dau", "tai-mui-hong",
        "Viêm niêm mạc xoang gây nghẹt mũi, chảy dịch mũi và nặng mặt quanh vùng trán hoặc má.",
        "Sốt cao, sưng đau vùng mắt/trán, nhìn đôi hoặc triệu chứng kéo dài hơn 10 ngày.",
        "Ghi rõ tiền sử dị ứng và thời gian nghẹt mũi trước khi hỏi dược sĩ về cách chăm sóc mũi an toàn."),
      t("viem-mui-di-ung", "Viêm mũi dị ứng", "dau", "di-ung",
        "Phản ứng của niêm mạc mũi với bụi mịn, phấn hoa hoặc thay đổi thời tiết gây hắt hơi, ngứa mũi.",
        "Khò khè, khó thở, sưng môi/mắt hoặc viêm mũi ảnh hưởng nặng đến giấc ngủ.",
        "Khai báo các thuốc kháng histamin đã dùng trước đó để tránh trùng hoạt chất."),
      t("kho-mat-moi-mat", "Khô mắt & mỏi mắt", "dau", "mat",
        "Cảm giác cộm rát, mỏi mắt thường gặp ở người làm việc lâu trước máy tính hoặc môi trường điều hòa.",
        "Đau nhức mắt dữ dội, nhìn mờ đột ngột, chói sáng nhiều hoặc chảy ghèn vàng xanh.",
        "Kiểm tra hạn sử dụng và điều kiện bảo quản của các lọ dung dịch nhỏ mắt đang có trong tủ thuốc."),
      t("viem-ket-mac", "Viêm kết mạc (đau mắt đỏ)", "dau", "mat",
        "Tình trạng đỏ mắt, chảy nước mắt và tiết ghèn do kích ứng, dị ứng hoặc tác nhân nhiễm khuẩn/virus.",
        "Giảm thị lực, đau mắt nhiều, nhạy cảm ánh sáng mạnh hoặc kéo dài không cải thiện.",
        "Không tự ý nhỏ thuốc chứa corticoid khi chưa được bác sĩ nhãn khoa thăm khám."),
      t("sau-rang-dau-rang", "Sâu răng & đau răng", "dau", "rang-ham-mat",
        "Cơn đau nhức răng khi ăn đồ nóng/lạnh hoặc về đêm do tổn thương men răng và ngà răng.",
        "Sưng mặt, sốt, khó nuốt, há miệng khó hoặc chảy mủ quanh nướu.",
        "Thuốc giảm đau chỉ mang tính tạm thời; cần khám nha sĩ để xử lý nguyên nhân."),
      t("nhiet-mieng-viem-loet", "Nhiệt miệng & viêm nướu", "dau", "rang-ham-mat",
        "Các vết loét nhỏ gây xót trong khoang miệng hoặc sưng đỏ, dễ chảy máu ở nướu.",
        "Vết loét lớn không lành sau 2 tuần, sốt hoặc khó ăn uống kéo dài.",
        "Hỏi dược sĩ về vệ sinh răng miệng phù hợp và tránh bôi các sản phẩm không rõ nguồn gốc."),
    ],
  },
  {
    id: "co",
    label: "Cổ",
    shortDesc: "Tai mũi họng, thanh quản và tuyến giáp",
    hotspot: { x: 50, y: 20 },
    topics: [
      t("viem-hong-cap", "Viêm họng cấp", "co", "tai-mui-hong",
        "Cảm giác đau rát họng, nuốt vướng thường gặp khi giao mùa hoặc nhiễm virus đường hô hấp trên.",
        "Sốt cao liên tục, khó thở, nuốt nghẹn nước bọt hoặc nổi hạch cổ sưng đau.",
        "Không tự ý mua kháng sinh khi chưa có đơn và đánh giá của bác sĩ."),
      t("viem-amidan", "Viêm amidan", "co", "tai-mui-hong",
        "Tình trạng sưng đỏ amidan gây đau họng, hơi thở có mùi hoặc sốt nhẹ.",
        "Amidan sưng to gây khó thở, khó mở miệng hoặc tái phát nhiều lần trong năm.",
        "Ghi rõ lịch sử dị ứng kháng sinh (nếu có) trước khi gửi đơn thuốc cho dược sĩ."),
      t("khan-tieng-viem-thanh-quan", "Khàn tiếng & viêm thanh quản", "co", "tai-mui-hong",
        "Thay đổi giọng nói, nói hụt hơi sau khi nói nhiều, la hét hoặc cảm lạnh.",
        "Khàn tiếng kéo dài trên 2 tuần, khó thở hoặc ho ra máu.",
        "Nghỉ giọng và giữ ẩm đường thở; đi khám tai mũi họng nếu không cải thiện."),
      t("dau-moi-co-vai-gay", "Đau mỏi cổ vai gáy", "co", "co-xuong-khop",
        "Căng cứng vùng cơ cổ và vai, thường liên quan tư thế ngồi học hoặc làm việc kéo dài.",
        "Đau lan xuống tay kèm tê bì, yếu cơ hoặc xuất hiện sau chấn thương.",
        "Trao đổi dược sĩ trước khi kết hợp thuốc bôi và thuốc uống giảm đau để tránh trùng hoạt chất."),
      t("nhiem-trung-tuyen-giap", "Theo dõi bệnh tuyến giáp", "co", "noi-tiet",
        "Các vấn đề như suy giáp hoặc cường giáp cần theo dõi xét nghiệm và dùng thuốc đều đặn theo chỉ định.",
        "Tim đập nhanh bất thường, sụt cân nhanh, run tay hoặc sưng vùng cổ trước.",
        "Tuân thủ lịch uống thuốc tuyến giáp đúng giờ và thông báo khi đang dùng thực phẩm bổ sung sắt/canxi."),
      t("viem-tai-giua", "Đau tai & viêm tai", "co", "tai-mui-hong",
        "Cảm giác ù tai, đau nhức hoặc nặng tai thường đi kèm viêm mũi họng.",
        "Chảy dịch tai, sốt cao, chóng mặt hoặc giảm thính lực đột ngột.",
        "Không tự nhỏ dung dịch vào tai khi chưa chắc chắn màng nhĩ còn nguyên vẹn."),
      t("ho-kich-ung-co-hong", "Ngứa rát họng & ho kích ứng", "co", "ho-hap",
        "Cơn ho từng cơn do kích ứng khói bụi, không khí khô hoặc dịch mũi chảy sau.",
        "Ho kéo dài trên 3 tuần, ho ra máu hoặc kèm khó thở, sốt cao.",
        "Cung cấp thông tin ho khan hay ho có đờm khi tóm tắt cho dược sĩ."),
      t("noi-hach-co", "Nổi hạch vùng cổ", "co", "tai-mui-hong",
        "Hạch có thể phản ứng khi cơ thể đang viêm họng, sâu răng hoặc nhiễm virus.",
        "Hạch lớn nhanh, cứng, ít di động, tồn tại quá 2–3 tuần hoặc kèm sụt cân, sốt đêm.",
        "Cần đi khám bác sĩ để đánh giá nguyên nhân thay vì tự dùng thuốc giảm sưng."),
    ],
  },
  {
    id: "nguc",
    label: "Ngực",
    shortDesc: "Hô hấp, phổi và tim mạch",
    hotspot: { x: 50, y: 33 },
    topics: [
      t("cum-mua", "Cúm mùa", "nguc", "ho-hap",
        "Nhiễm virus đường hô hấp cấp gây sốt, đau nhức mình mẩy, ho và mệt mỏi.",
        "Khó thở, thở nhanh, đau tức ngực, lú lẫn hoặc sốt cao không giảm.",
        "Theo dõi nhiệt độ cơ thể và kiểm tra trùng hoạt chất nếu đang dùng thuốc cảm phối hợp."),
      t("ho-khan-keo-dai", "Ho kéo dài", "nguc", "ho-hap",
        "Cơn ho tồn tại nhiều tuần có thể do hậu nhiễm virus, dị ứng, trào ngược hoặc tác dụng phụ thuốc.",
        "Ho ra máu, khó thở, đau ngực hoặc sụt cân không rõ nguyên nhân.",
        "Liệt kê đầy đủ các thuốc đang dùng (nhất là thuốc huyết áp) khi trao đổi với bác sĩ/dược sĩ."),
      t("viem-phe-quan", "Viêm phế quản", "nguc", "ho-hap",
        "Viêm niêm mạc đường dẫn khí gây ho có đờm hoặc ho khan, đôi khi kèm khò khè nhẹ.",
        "Sốt cao, khó thở, môi tái hoặc đờm đổi màu kèm đau ngực.",
        "Thuốc kê đơn cho hô hấp chỉ được bán khi có đơn bác sĩ đã được dược sĩ duyệt."),
      t("hen-phe-quan", "Theo dõi hen phế quản", "nguc", "ho-hap",
        "Bệnh mạn tính đường thở cần quản lý bằng thuốc dự phòng và thuốc cắt cơn theo kế hoạch của bác sĩ.",
        "Lên cơn khó thở cấp, nói không hết câu hoặc không đáp ứng với thuốc cắt cơn theo đơn.",
        "Luôn kiểm tra hạn dùng và số liều còn lại của bình xịt trong mục Tủ thuốc."),
      t("tang-huyet-ap", "Tăng huyết áp", "nguc", "tim-mach",
        "Huyết áp tăng cao kéo dài thường ít triệu chứng rõ rệt nhưng cần theo dõi và dùng thuốc đều đặn.",
        "Huyết áp tăng rất cao kèm đau đầu dữ dội, đau ngực, khó thở hoặc mờ mắt.",
        "Không tự ý ngưng thuốc huyết áp khi thấy chỉ số tạm ổn; hỏi bác sĩ trước khi thay đổi."),
      t("hoi-hop-tim-dap-nhanh", "Hồi hộp & tim đập nhanh", "nguc", "tim-mach",
        "Cảm giác tim đập mạnh hoặc nhanh hơn bình thường, có thể do căng thẳng, caffeine hoặc bệnh lý tim mạch.",
        "Kèm đau tức ngực, khó thở, choáng váng hoặc ngất — cần gọi cấp cứu 115 ngay.",
        "Báo ngay cho bác sĩ nếu triệu chứng xuất hiện sau khi bắt đầu một loại thuốc mới."),
      t("mo-mau-cao", "Rối loạn mỡ máu", "nguc", "noi-tiet",
        "Chỉ số cholesterol hoặc triglyceride tăng cao, thường được phát hiện qua xét nghiệm định kỳ.",
        "Đau thắt ngực, tê bì chi hoặc khó thở cần đi khám tim mạch sớm.",
        "Kết hợp dùng thuốc theo đơn và theo dõi lịch tái khám định kỳ trong mục Sắp hết & tái khám."),
      t("trao-nguoc-tuc-nguc", "Nóng rát sau xương ức", "nguc", "tieu-hoa",
        "Cảm giác nóng rát vùng ngực trên sau ăn hoặc khi nằm, thường gặp trong trào ngược dạ dày thực quản.",
        "Đau ngực đè ép lan sang vai/cánh tay/hàm, vã mồ hôi hoặc khó thở (gọi 115).",
        "Không tự đoán đau ngực chỉ do dạ dày khi chưa được loại trừ nguyên nhân tim mạch."),
    ],
  },
  {
    id: "bung",
    label: "Bụng",
    shortDesc: "Dạ dày, tiêu hóa và thận tiết niệu",
    hotspot: { x: 50, y: 48 },
    topics: [
      t("viem-loet-da-day", "Đau dạ dày & trào ngược", "bung", "tieu-hoa",
        "Đau âm ỉ hoặc nóng rát vùng thượng vị, ợ hơi, ợ chua, dễ nặng hơn khi ăn uống thất thường.",
        "Nôn ra máu, đi ngoài phân đen, sụt cân nhanh hoặc đau bụng dữ dội.",
        "Khai báo tiền sử dạ dày khi mua hoặc gửi đơn thuốc giảm đau, kháng viêm."),
      t("tieu-chay-cap", "Tiêu chảy cấp", "bung", "tieu-hoa",
        "Đi ngoài phân lỏng nhiều lần trong ngày, dễ gây mất nước và điện giải nếu không theo dõi.",
        "Sốt cao, phân có máu, dấu hiệu mất nước nặng (môi khô, lừ đừ, tiểu ít).",
        "Hỏi dược sĩ về hướng dẫn bù nước – điện giải an toàn theo độ tuổi."),
      t("tao-bon-keo-dai", "Táo bón", "bung", "tieu-hoa",
        "Đi tiêu khó, phân khô cứng hoặc ít hơn bình thường do thiếu nước, chất xơ hoặc tác dụng phụ thuốc.",
        "Đau bụng dữ dội, đi ngoài ra máu, sụt cân hoặc táo bón kéo dài không rõ lý do.",
        "Không lạm dụng thuốc nhuận tràng kích thích trong thời gian dài khi chưa có chỉ định."),
      t("day-hoi-kho-tieu", "Đầy hơi & khó tiêu", "bung", "tieu-hoa",
        "Cảm giác chướng bụng, no nhanh sau ăn, thường liên quan chế độ ăn hoặc rối loạn tiêu hóa nhẹ.",
        "Đau bụng ngày càng tăng, nôn liên tục hoặc vàng da/vàng mắt.",
        "Ghi chú các bữa ăn và thuốc vừa dùng để bác sĩ, dược sĩ dễ đánh giá."),
      t("ngo-doc-thuc-pham", "Nghi ngộ độc thực phẩm", "bung", "tieu-hoa",
        "Buồn nôn, nôn, đau quặn bụng hoặc tiêu chảy sau khi dùng thực phẩm không đảm bảo vệ sinh.",
        "Nôn không cầm được, co giật, mờ mắt, khó thở hoặc dấu hiệu mất nước rõ.",
        "Giữ lại thông tin thực phẩm đã ăn và đi khám sớm nếu triệu chứng nặng."),
      t("viem-duong-tiet-nieu", "Viêm đường tiết niệu", "bung", "than-tiet-nieu",
        "Tiểu buốt, tiểu rắt hoặc cảm giác căng tức vùng bụng dưới.",
        "Sốt cao, rét run, đau vùng hông lưng hoặc tiểu ra máu.",
        "Cần khám bác sĩ để làm xét nghiệm và kê đơn phù hợp; không tự mua kháng sinh."),
      t("soi-than", "Theo dõi sỏi thận", "bung", "than-tiet-nieu",
        "Sỏi tiết niệu có thể gây đau âm ỉ hoặc từng cơn vùng hông lưng lan xuống bụng dưới.",
        "Cơn đau quặn dữ dội, nôn nhiều, bí tiểu hoặc sốt kèm rét run.",
        "Uống đủ nước theo khuyến cáo bác sĩ và tái khám định kỳ theo hẹn."),
      t("dai-thao-duong", "Theo dõi đường huyết", "bung", "noi-tiet",
        "Quản lý đái tháo đường đòi hỏi theo dõi chỉ số đường huyết, dinh dưỡng và thuốc đúng giờ.",
        "Run rẩy, vã mồ hôi lạnh, lơ mơ (hạ đường huyết) hoặc khát nước nhiều kèm buồn nôn.",
        "Dùng lịch nhắc uống thuốc hàng ngày và báo bác sĩ khi chỉ số thay đổi bất thường."),
    ],
  },
  {
    id: "tu-chi",
    label: "Tứ chi",
    shortDesc: "Cơ xương khớp, tê bì và vận động",
    hotspot: { x: 44, y: 73 },
    topics: [
      t("dau-moi-khop-goi", "Đau mỏi khớp gối", "tu-chi", "co-xuong-khop",
        "Khó chịu khi lên xuống cầu thang, ngồi lâu đứng dậy hoặc vận động mạnh.",
        "Khớp sưng nóng đỏ, mất khả năng đi lại, biến dạng khớp hoặc kèm sốt.",
        "Trao đổi dược sĩ trước khi phối hợp nhiều sản phẩm giảm đau khác nhau."),
      t("thoai-hoa-khop", "Thoái hóa khớp", "tu-chi", "co-xuong-khop",
        "Tình trạng hao mòn sụn khớp theo thời gian gây cứng khớp buổi sáng và giảm linh hoạt.",
        "Đau kéo dài làm hạn chế sinh hoạt hoặc sưng khớp tái diễn nhiều đợt.",
        "Lưu đơn khám chuyên khoa vào Ví đơn thuốc để dễ theo dõi khi tái khám."),
      t("loang-xuong", "Loãng xương", "tu-chi", "co-xuong-khop",
        "Mật độ xương giảm khiến xương giòn hơn, tăng nguy cơ gãy xương khi va chạm nhẹ.",
        "Đau lưng cấp sau mang vác/té ngã hoặc chiều cao giảm nhanh bất thường.",
        "Hỏi bác sĩ/dược sĩ về khoảng cách giờ uống khi dùng chung thuốc điều trị với canxi hoặc sắt."),
      t("cang-co-chuot-rut", "Căng cơ & chuột rút", "tu-chi", "co-xuong-khop",
        "Co rút hoặc đau cơ tạm thời sau tập luyện, đứng lâu hoặc mất điện giải.",
        "Đau không giảm sau nhiều ngày, sưng bầm lan rộng hoặc yếu cơ rõ rệt.",
        "Theo dõi lượng nước uống hàng ngày và nghỉ ngơi phù hợp."),
      t("te-bi-tay-chan", "Tê bì tay chân", "tu-chi", "than-kinh",
        "Cảm giác châm chích hoặc tê ở đầu ngón tay, chân khi ngồi sai tư thế hoặc chèn ép thần kinh.",
        "Tê yếu đột ngột một bên người, méo miệng hoặc mất cảm giác lan rộng.",
        "Khám bác sĩ sớm nếu tê bì lặp lại nhiều lần hoặc kèm bệnh nền như tiểu đường."),
      t("suy-gian-tinh-mach", "Nặng chân & giãn tĩnh mạch", "tu-chi", "tim-mach",
        "Cảm giác nặng mỏi bắp chân cuối ngày, nhất là ở người đứng hoặc ngồi nhiều giờ.",
        "Sưng đau đỏ một bên chân, da đổi màu hoặc loét vùng cổ chân.",
        "Cần bác sĩ chuyên khoa đánh giá trước khi dùng thuốc hoặc thiết bị hỗ trợ."),
      t("bong-gan-chan-thuong", "Bong gân & chấn thương nhẹ", "tu-chi", "co-xuong-khop",
        "Tổn thương dây chằng hoặc mô mềm quanh khớp sau trượt ngã, chơi thể thao.",
        "Không chịu được sức nặng, biến dạng rõ hoặc đau dữ dội kéo dài.",
        "Nên chụp kiểm tra nếu nghi ngờ nứt/gãy xương."),
      t("gout-dau-ngon-chan", "Cơn đau khớp do Gout", "tu-chi", "co-xuong-khop",
        "Cơn sưng nóng đỏ đột ngột thường bắt đầu ở khớp ngón chân cái hoặc cổ chân.",
        "Sốt cao, nhiều khớp sưng cùng lúc hoặc đau dữ dội tái phát thường xuyên.",
        "Không tự ý dùng lại đơn thuốc cũ khi chưa hỏi bác sĩ điều trị."),
    ],
  },
  {
    id: "da",
    label: "Da",
    shortDesc: "Da liễu, nấm da, dị ứng ngoài da",
    hotspot: { x: 29, y: 43 },
    topics: [
      t("me-day-di-ung-da", "Mề đay & nổi mẩn ngứa", "da", "di-ung",
        "Các nốt sẩn phù gây ngứa có thể xuất hiện do thực phẩm, thời tiết, côn trùng hoặc thuốc.",
        "Kèm sưng môi/mắt/lưỡi, khó thở hoặc chóng mặt (phản vệ — gọi 115 ngay).",
        "Ghi lại thực phẩm hoặc thuốc mới sử dụng trong vòng 48 giờ gần nhất."),
      t("viem-da-co-dia", "Viêm da cơ địa & chàm", "da", "da-toc-mong",
        "Da khô, đỏ, ngứa kéo dài hoặc tái phát khi thời tiết hanh khô, tiếp xúc hóa chất.",
        "Vùng da chảy dịch vàng, đau rát, sưng nề hoặc kèm sốt.",
        "Hỏi dược sĩ về dưỡng ẩm dịu nhẹ và tránh tự bôi thuốc corticoid kéo dài."),
      t("nam-da-hac-lao", "Nấm da & nước ăn chân", "da", "da-toc-mong",
        "Mảng da đỏ có viền rõ, bong vảy và ngứa, thường gặp ở vùng ẩm ướt.",
        "Lan rộng nhanh, đau nhức hoặc nhiễm trùng mủ.",
        "Giữ da khô thoáng và không dùng chung khăn/quần áo với người khác."),
      t("mun-trung-ca", "Mụn trứng cá", "da", "da-toc-mong",
        "Tình trạng bít tắc lỗ chân lông gây mụn đầu trắng, đầu đen hoặc mụn viêm.",
        "Mụn nang lớn, đau nhiều, để lại sẹo hoặc lan rộng trên mặt/lưng.",
        "Cẩn trọng khi kết hợp nhiều hoạt chất bôi da và luôn kiểm tra chống nắng hàng ngày."),
      t("viem-da-tiep-xuc", "Viêm da tiếp xúc", "da", "da-toc-mong",
        "Đỏ rát hoặc nổi mụn nước tại vùng da vừa chạm hóa chất, mỹ phẩm, kim loại hoặc côn trùng.",
        "Phồng rộp diện rộng, gần mắt/miệng hoặc có dấu hiệu nhiễm trùng.",
        "Rửa nhẹ bằng nước sạch và tránh chà xát vùng da tổn thương."),
      t("chay-nang-bong-nhe", "Cháy nắng & bỏng nhiệt nhẹ", "da", "da-toc-mong",
        "Da ửng đỏ, rát nhẹ sau khi tiếp xúc nắng gắt hoặc vật nóng.",
        "Bỏng phồng rộp lớn, vùng mặt/bàn tay/khớp hoặc bỏng do hóa chất/điện.",
        "Không tự bôi mẹo dân gian (kem đánh răng, nước mắm...) lên vết bỏng."),
      t("rung-toc-nhieu", "Rụng tóc nhiều", "da", "da-toc-mong",
        "Có thể liên quan căng thẳng, thiếu dưỡng chất, thay đổi nội tiết hoặc bệnh lý da đầu.",
        "Rụng tóc thành mảng tròn, kèm ngứa rát da đầu hoặc mệt mỏi kéo dài.",
        "Trao đổi bác sĩ để kiểm tra nguyên nhân trước khi dùng thực phẩm bổ sung liều cao."),
      t("viem-nam-mong", "Vấn đề về móng & nấm móng", "da", "da-toc-mong",
        "Móng đổi màu, dày sừng hoặc dễ gãy do nấm hoặc chấn thương nhỏ.",
        "Sưng nóng đau quanh khóe móng, chảy mủ hoặc lan sang nhiều móng.",
        "Kiên nhẫn theo dõi dài ngày theo chỉ dẫn bác sĩ da liễu."),
    ],
  },
  {
    id: "toan-than",
    label: "Toàn thân",
    shortDesc: "Sốt, dị ứng toàn thân, chuyển hóa",
    hotspot: { x: 69, y: 39 },
    topics: [
      t("sot-sieu-vi", "Sốt siêu vi & mệt mỏi", "toan-than", "ho-hap",
        "Phản ứng sốt kèm đau mỏi người khi cơ thể chống lại virus thông thường.",
        "Sốt cao trên 39.5°C không hạ, phát ban xuất huyết, lơ mơ, co giật hoặc khó thở.",
        "Luôn đo nhiệt độ bằng nhiệt kế và ghi chú giờ sốt để báo bác sĩ."),
      t("sot-xuat-huyet", "Theo dõi sốt xuất huyết", "toan-than", "ho-hap",
        "Sốt cao đột ngột, đau đầu, đau sau hốc mắt và đau cơ khớp trong mùa dịch.",
        "Đau bụng nhiều, nôn liên tục, chảy máu chân răng/mũi, tay chân lạnh hoặc li bì.",
        "Cần đi khám để xét nghiệm sớm; tránh tự ý dùng thuốc giảm đau khi chưa loại trừ sốt xuất huyết."),
      t("di-ung-thuoc", "Phản ứng nghi dị ứng thuốc", "toan-than", "di-ung",
        "Phát ban, ngứa, buồn nôn hoặc sưng phù xảy ra sau khi dùng một loại thuốc mới.",
        "Khó thở, khò khè, sưng họng/môi, tụt huyết áp — gọi cấp cứu 115 ngay.",
        "Ngừng nghi phạm theo hướng dẫn bác sĩ và cập nhật ngay vào Thẻ sức khỏe khẩn cấp."),
      t("suy-nhuoc-met-moi", "Mệt mỏi & suy nhược cơ thể", "toan-than", "noi-tiet",
        "Cảm giác thiếu năng lượng kéo dài do thiếu ngủ, áp lực học tập/làm việc hoặc thiếu máu.",
        "Sụt cân không rõ lý do, sốt nhẹ kéo dài, tim đập nhanh hoặc khó thở khi gắng sức.",
        "Nên kiểm tra sức khỏe tổng quát trước khi tự bổ sung nhiều loại vitamin cùng lúc."),
      t("thieu-mau-thieu-sat", "Thiếu máu & hoa mắt", "toan-than", "noi-tiet",
        "Da xanh xao, hay hoa mắt chóng mặt và dễ mệt khi làm việc nhẹ.",
        "Khó thở, đau ngực, ngất hoặc chảy máu bất thường.",
        "Chỉ bổ sung sắt theo xét nghiệm và hướng dẫn chuyên môn để tránh dư thừa."),
      t("roi-loan-tieu-hoa-mua-nang", "Mất nước mùa nắng nóng", "toan-than", "tieu-hoa",
        "Khô miệng, nước tiểu sẫm màu, mệt lả khi hoạt động ngoài trời hoặc sốt/tiêu chảy.",
        "Lơ mơ, tim đập nhanh, không đi tiểu hoặc chuột rút nặng.",
        "Ưu tiên bổ sung nước sạch đều đặn và nghỉ nơi thoáng mát."),
      t("tien-su-benh-nen", "Quản lý nhiều bệnh nền", "toan-than", "tim-mach",
        "Người có đồng thời huyết áp, mỡ máu, tiểu đường cần theo dõi tổng thể mọi đơn thuốc đang dùng.",
        "Xuất hiện triệu chứng mới bất thường sau khi thêm hoặc đổi bất kỳ thuốc nào.",
        "Dùng Ví đơn thuốc và Tủ thuốc để tránh dùng trùng hoạt chất giữa các lần khám."),
      t("phan-ung-sau-tiem", "Theo dõi sức khỏe sau tiêm", "toan-than", "di-ung",
        "Đau mỏi nhẹ chỗ tiêm hoặc sốt nhẹ thoáng qua có thể gặp trong 1–2 ngày đầu.",
        "Sốt cao kéo dài, nổi mề đay toàn thân, khó thở hoặc co giật.",
        "Tuân thủ hướng dẫn theo dõi tại cơ sở tiêm chủng và giữ giấy xác nhận tiêm."),
    ],
  },
];

export const ALL_TOPICS: HealthTopic[] = BODY_REGIONS.flatMap((r) => r.topics);

export function countTopicsBySpecialty(id: SpecialtyId): number {
  return ALL_TOPICS.filter((topic) => topic.specialtyId === id).length;
}

export function getRegionLabel(id: BodyRegionId): string {
  return BODY_REGIONS.find((r) => r.id === id)?.label ?? id;
}

export function getSpecialtyName(id: SpecialtyId): string {
  return SPECIALTIES.find((s) => s.id === id)?.name ?? id;
}
