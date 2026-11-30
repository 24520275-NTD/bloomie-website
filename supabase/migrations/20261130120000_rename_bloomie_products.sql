begin;

do $$
declare
  updated_products integer;
begin
  update public.products as product
  set name = names.name
  from (
    values
      ('the-tu-vung', 'Bộ Thẻ Từ Vựng Bloomie Bé Vui Trò Chuyện Giấy Cứng Bo Góc cho Trẻ 3+ Tuổi Kèm Học Liệu Số, Sổ Hướng Dẫn Tương Tác & Giấy Ghi Chép Tiến Bộ - Phát Triển Ngôn Ngữ & Giao Tiếp'),
      ('ghep-hinh-logic', 'Bộ Ghép Hình Logic Bloomie Tìm Đôi Bạn Bìa Cứng cho Trẻ 3+ Tuổi Kèm Học Liệu Số, Sổ Hướng Dẫn Tương Tác & Giấy Ghi Chép Tiến Bộ - Phát Triển Tư Duy & Logic'),
      ('bo-oc-van', 'Bộ Ốc Vặn Bloomie Bàn Tay Khéo Nhựa PP An Toàn cho Trẻ 3+ Tuổi Kèm Học Liệu Số, Sổ Hướng Dẫn Tương Tác & Giấy Ghi Chép Tiến Bộ - Phát Triển Vận Động Tinh')
  ) as names(id, name)
  where product.id = names.id;

  get diagnostics updated_products = row_count;
  if updated_products <> 3 then
    raise exception 'Expected 3 Bloomie products, updated %', updated_products;
  end if;
end;
$$;

commit;
