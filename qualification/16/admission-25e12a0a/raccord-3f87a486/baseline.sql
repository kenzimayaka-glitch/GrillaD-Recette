-- Revue privée avant décision. Lecture du catalogue exclusivement. Aucun DDL.
with expected(name,sha) as (values
 ('auth_finish','3cb2ebf93b8020a8b76eee1d1ca878589927bb4559bbba7360fe9a4c5e1bc2dc'),
 ('first_use_ready','042d248ff70596131b1d095bf54708f80419efba4ad64224756178115f75bdb2'),
 ('scope','432df2d1c8ee3c7b3f907fa4646e3505a95eb32bedbdeb5e793a4610f44474c1'),
 ('snapshot','69ec5c88288bc6cf1f50e24e6f892492bee04b12c64fad799129e386c99b8d84')
)
select name, count(p.oid)=1 and bool_and(encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=sha and p.prosecdef) as source_unchanged
from expected left join pg_catalog.pg_proc p on p.proname=name
and p.pronamespace=pg_catalog.to_regnamespace('grillad_private')
group by name order by name;
