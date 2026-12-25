/** CODATA 2022 recommended values, taken from the NIST table of fundamental physical constants. */
export interface Constant {
  group: string;
  name: string;
  symbol: string;
  /** Mantissa as published (all digits), and power of ten. */
  digits: string;
  exp: number;
  /** Standard uncertainty with the same power of ten; empty when exact. */
  unc: string;
  unit: string;
  /** Exact by definition, but the decimal expansion does not end. */
  truncated: boolean;
}
// group|name|symbol|mantissa|exponent|uncertainty|unit|t = truncated exact value
const RAW = `Universal|Speed of light in vacuum|c|299792458|0||m s^-1|
Universal|Newtonian constant of gravitation|G|6.67430|-11|0.00015|m^3 kg^-1 s^-2|
Universal|Planck constant|h|6.62607015|-34||J Hz^-1|
Universal|Reduced Planck constant|ħ|1.054571817|-34||J s|t
Universal|Planck length|l_P|1.616255|-35|0.000018|m|
Universal|Planck mass|m_P|2.176434|-8|0.000024|kg|
Universal|Planck time|t_P|5.391247|-44|0.000060|s|
Universal|Planck temperature|T_P|1.416784|32|0.000016|K|
Electromagnetic|Elementary charge|e|1.602176634|-19||C|
Electromagnetic|Vacuum electric permittivity|ε₀|8.8541878188|-12|0.0000000014|F m^-1|
Electromagnetic|Vacuum magnetic permeability|μ₀|1.25663706127|-6|0.00000000020|N A^-2|
Electromagnetic|Characteristic impedance of vacuum|Z₀|376.730313412|0|0.000000059|ohm|
Electromagnetic|Magnetic flux quantum|Φ₀|2.067833848|-15||Wb|t
Electromagnetic|Conductance quantum|G₀|7.748091729|-5||S|t
Electromagnetic|Josephson constant|K_J|483597.8484|9||Hz V^-1|t
Electromagnetic|Von Klitzing constant|R_K|25812.80745|0||ohm|t
Electromagnetic|Bohr magneton|μ_B|9.2740100657|-24|0.0000000029|J T^-1|
Electromagnetic|Nuclear magneton|μ_N|5.0507837393|-27|0.0000000016|J T^-1|
Atomic and nuclear|Fine-structure constant|α|7.2973525643|-3|0.0000000011||
Atomic and nuclear|Inverse fine-structure constant|α⁻¹|137.035999177|0|0.000000021||
Atomic and nuclear|Rydberg constant|R∞|10973731.568157|0|0.000012|m^-1|
Atomic and nuclear|Bohr radius|a₀|5.29177210544|-11|0.00000000082|m|
Atomic and nuclear|Hartree energy|E_h|4.3597447222060|-18|0.0000000000048|J|
Atomic and nuclear|Electron mass|mₑ|9.1093837139|-31|0.0000000028|kg|
Atomic and nuclear|Electron mass energy equivalent in MeV|mₑc²|0.51099895069|0|0.00000000016|MeV|
Atomic and nuclear|Electron charge to mass quotient|−e/mₑ|-1.75882000838|11|0.00000000055|C kg^-1|
Atomic and nuclear|Electron magnetic moment|μₑ|-9.2847646917|-24|0.0000000029|J T^-1|
Atomic and nuclear|Electron g factor|gₑ|-2.00231930436092|0|0.00000000000036||
Atomic and nuclear|Compton wavelength|λ_C|2.42631023538|-12|0.00000000076|m|
Atomic and nuclear|Classical electron radius|rₑ|2.8179403205|-15|0.0000000013|m|
Atomic and nuclear|Thomson cross section|σₑ|6.6524587051|-29|0.0000000062|m^2|
Atomic and nuclear|Muon mass|m_μ|1.883531627|-28|0.000000042|kg|
Atomic and nuclear|Tau mass|m_τ|3.16754|-27|0.00021|kg|
Atomic and nuclear|Proton mass|m_p|1.67262192595|-27|0.00000000052|kg|
Atomic and nuclear|Proton mass energy equivalent in MeV|m_pc²|938.27208943|0|0.00000029|MeV|
Atomic and nuclear|Proton-electron mass ratio|m_p/mₑ|1836.152673426|0|0.000000032||
Atomic and nuclear|Proton rms charge radius|r_p|8.4075|-16|0.0064|m|
Atomic and nuclear|Proton magnetic moment|μ_p|1.41060679545|-26|0.00000000060|J T^-1|
Atomic and nuclear|Proton g factor|g_p|5.5856946893|0|0.0000000016||
Atomic and nuclear|Proton gyromagnetic ratio|γ_p|2.6752218708|8|0.0000000011|s^-1 T^-1|
Atomic and nuclear|Neutron mass|m_n|1.67492750056|-27|0.00000000085|kg|
Atomic and nuclear|Neutron mass energy equivalent in MeV|m_nc²|939.56542194|0|0.00000048|MeV|
Atomic and nuclear|Neutron magnetic moment|μ_n|-9.6623653|-27|0.0000023|J T^-1|
Atomic and nuclear|Deuteron mass|m_d|3.3435837768|-27|0.0000000010|kg|
Atomic and nuclear|Alpha particle mass|m_α|6.6446573450|-27|0.0000000021|kg|
Atomic and nuclear|Fermi coupling constant|G_F/(ħc)³|1.1663787|-5|0.0000006|GeV^-2|
Atomic and nuclear|Weak mixing angle|sin²θ_W|0.22305|0|0.00023||
Physico-chemical|Avogadro constant|N_A|6.02214076|23||mol^-1|
Physico-chemical|Boltzmann constant|k|1.380649|-23||J K^-1|
Physico-chemical|Boltzmann constant in eV/K|k|8.617333262|-5||eV K^-1|t
Physico-chemical|Molar gas constant|R|8.314462618|0||J mol^-1 K^-1|t
Physico-chemical|Faraday constant|F|96485.33212|0||C mol^-1|t
Physico-chemical|Atomic mass constant|mᵤ|1.66053906892|-27|0.00000000052|kg|
Physico-chemical|Atomic mass constant energy equivalent in MeV|mᵤc²|931.49410372|0|0.00000029|MeV|
Physico-chemical|Molar mass constant|Mᵤ|1.00000000105|-3|0.00000000031|kg mol^-1|
Physico-chemical|Molar volume of ideal gas (273.15 K, 100 kPa)|V_m|22.71095464|-3||m^3 mol^-1|t
Physico-chemical|Molar volume of ideal gas (273.15 K, 101.325 kPa)|V_m|22.41396954|-3||m^3 mol^-1|t
Physico-chemical|Loschmidt constant (273.15 K, 101.325 kPa)|n₀|2.686780111|25||m^-3|t
Physico-chemical|Stefan-Boltzmann constant|σ|5.670374419|-8||W m^-2 K^-4|t
Physico-chemical|First radiation constant|c₁|3.741771852|-16||W m^2|t
Physico-chemical|Second radiation constant|c₂|1.438776877|-2||m K|t
Physico-chemical|Wien wavelength displacement law constant|b|2.897771955|-3||m K|t
Physico-chemical|Wien frequency displacement law constant|b′|5.878925757|10||Hz K^-1|t
Adopted values|Standard acceleration of gravity|gₙ|9.80665|0||m s^-2|
Adopted values|Standard atmosphere|atm|101325|0||Pa|
Adopted values|Standard-state pressure|p°|100000|0||Pa|
Adopted values|Electron volt|eV|1.602176634|-19||J|
Adopted values|Hyperfine transition frequency of Cs-133|Δν_Cs|9192631770|0||Hz|
Adopted values|Luminous efficacy|K_cd|683|0||lm W^-1|`;
export const CONSTANTS: Constant[] = RAW.split('\n').map((l) => {
  const [group, name, symbol, digits, exp, unc, unit, t] = l.split('|');
  return { group, name, symbol, digits, exp: Number(exp), unc, unit, truncated: t === 't' };
});
