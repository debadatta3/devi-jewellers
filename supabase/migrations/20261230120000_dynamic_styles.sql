-- Allow new product styles without changing the website.
begin;
alter table devi_store.products drop constraint if exists products_style_check;
alter table devi_store.products add constraint products_style_check
  check (char_length(btrim(style)) between 1 and 80);
commit;
