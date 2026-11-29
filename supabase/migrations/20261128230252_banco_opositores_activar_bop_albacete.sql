update public.opposition_sources
set active = true, consultation_method = 'bop_albacete_sumario',
    base_url = 'https://bop.dipualba.es/'
where territory = 'Albacete' and source_type = 'boletin_provincial' and not active;

select cron.schedule('base12-opposition-albacete', '53 9,17 * * *', $job$
  do $run$
  begin
    perform opposition_worker_private.dispatch_albacete();
  exception when others then
    perform public.opposition_territorial_failure('bop_albacete_sumario', left(sqlerrm, 300));
  end;
  $run$;
$job$);
