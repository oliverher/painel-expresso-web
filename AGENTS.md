# Architecture rules
- Monthly imports retain their source workbook and feed the shared evaluation parser; operational volumes and unit attendance remain separate from NPS calculations to preserve established indicators.
- Spreadsheet sources supplied for the app are stored through Lovable Assets and referenced by their pointer URL to avoid adding large uploaded binaries to the repository.
- Parser changes from a new supplied specification are scoped to new imports, keeping legacy workbooks on their existing processing rules so historical totals remain unchanged.