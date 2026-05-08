# V1 默认 FRED Series

本文件记录 V1 默认宏观序列。来源均为 FRED 官方 series 页面；用途服务于学习、研究和假设验证，不构成投资建议。

| 类别 | Series ID | 名称 | 用途 | 来源 |
| --- | --- | --- | --- | --- |
| 利率 | `FEDFUNDS` | Federal Funds Effective Rate | 观察政策利率周期。 | <https://fred.stlouisfed.org/series/FEDFUNDS> |
| 利率 | `DGS10` | 10-Year Treasury Constant Maturity | 观察长端利率变化。 | <https://fred.stlouisfed.org/series/DGS10> |
| 利率 | `DGS2` | 2-Year Treasury Constant Maturity | 观察短端利率和收益率曲线。 | <https://fred.stlouisfed.org/series/DGS2> |
| 通胀 | `CPIAUCSL` | CPI All Items | 观察总体通胀。 | <https://fred.stlouisfed.org/series/CPIAUCSL> |
| 通胀 | `CPILFESL` | Core CPI | 观察核心通胀。 | <https://fred.stlouisfed.org/series/CPILFESL> |
| 通胀 | `PCEPI` | PCE Price Index | 观察 PCE 通胀。 | <https://fred.stlouisfed.org/series/PCEPI> |
| 通胀 | `PCEPILFE` | Core PCE Price Index | 观察核心 PCE 通胀。 | <https://fred.stlouisfed.org/series/PCEPILFE> |
| 就业 | `PAYEMS` | All Employees, Total Nonfarm | 观察非农就业。 | <https://fred.stlouisfed.org/series/PAYEMS> |
| 就业 | `UNRATE` | Unemployment Rate | 观察失业率。 | <https://fred.stlouisfed.org/series/UNRATE> |
| 就业 | `ICSA` | Initial Claims | 观察初请失业金。 | <https://fred.stlouisfed.org/series/ICSA> |
| 增长 | `GDPC1` | Real Gross Domestic Product | 观察实际 GDP。 | <https://fred.stlouisfed.org/series/GDPC1> |
| 增长 | `INDPRO` | Industrial Production: Total Index | 观察工业生产。 | <https://fred.stlouisfed.org/series/INDPRO> |
| 增长 | `RSAFS` | Advance Retail Sales | 观察零售销售。 | <https://fred.stlouisfed.org/series/RSAFS> |
| 能源 | `DCOILWTICO` | WTI Cushing Crude Oil Price | 观察能源冲击和通胀传导。 | <https://fred.stlouisfed.org/series/DCOILWTICO> |
| 金融条件 | `DTWEXBGS` | Nominal Broad U.S. Dollar Index | 观察美元指数代理。 | <https://fred.stlouisfed.org/series/DTWEXBGS> |
| 金融条件 | `NFCI` | Chicago Fed National Financial Conditions Index | 观察金融条件代理。 | <https://fred.stlouisfed.org/series/NFCI> |

## 使用边界

- V1 只拉取用户启用的少量宏观序列，不做 FRED 全量镜像。
- 宏观序列用于补充“数据证据”，不能单独生成买入、卖出或仓位建议。
- 任何导出内容只包含 series id、用途、摘要和来源链接，不包含 API Key 或内部错误信息。
