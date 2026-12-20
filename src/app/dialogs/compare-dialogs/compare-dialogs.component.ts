import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ChangeDetectionStrategy} from '@angular/core';
import {
  AnalysisService, BETWEENNESS_CENTRALITY, CLOSENESS_CENTRALITY, HARMONIC_CENTRALITY,
  DEGREE_CENTRALITY,
  FIRSTNEIGHBOR,
  KEYPATHWAYMINER, LEIDENCLUSTERING, LOUVAINCLUSTERING, MAX_TASKS,
  MULTISTEINER, NETWORK_PROXIMITY,
  PATHWAYENRICHMENT,
  TRUSTRANK, algorithmNames
} from '../../services/analysis/analysis.service';
import {Task} from '../../interfaces';
import {LoggerService} from 'src/app/services/logger/logger.service';
import {NetexControllerService} from 'src/app/services/netex-controller/netex-controller.service';
import {DrugstoneConfigService} from 'src/app/services/drugstone-config/drugstone-config.service';
import {Algorithm, AlgorithmType, QuickAlgorithmType, Wrapper} from 'src/app/interfaces';

@Component({
  selector: 'app-compare-dialogs',
  standalone: false,
  styleUrl: './compare-dialogs.component.scss',
  templateUrl: './compare-dialogs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class CompareDialogsComponent {
  // public means html may also use it private means only this ts file
  constructor(public analysis: AnalysisService, public drugstoneConfig: DrugstoneConfigService, public logger: LoggerService, private netex: NetexControllerService) {
    }

@Input() 
public show = false; //open/closed switch
@Output() 
public showChange = new EventEmitter<boolean>(); //a messenger for reporting back to the page
@Input()
  public target: 'drug' | 'drug-target' | 'gene' | 'clustering';
@Output()
  public taskEvent = new EventEmitter<object>(); // to deliver finished task tokens

// public get candidates(): Task[] {
//     return this.analysis.tasks.filter(t => t.info.done);
//   }

public tokenA: string | null = null;
public tokenB: string | null = null;

// Parameters of the selected tasks; any means "don't check the type", because the parameters are a big dict
public paramsA: any = null; 
public paramsB: any = null;

public tokenAAlgorithmName: string | undefined = undefined; //Algorithm names
public tokenBAlgorithmName: string | undefined = undefined;

public targetNames: Record<string, string> = {
  'drug': 'Drug search',
  'drug-target': 'Target identification',
  'gene': 'Pathway enrichment',
  'clustering': 'Clustering'
};

// Readable labels for parameter keys, copied from the analysis panel's Parameters tab
public paramLabels: Record<string, string> = {
  'ppiDataset': 'Protein-Protein Interaction Dataset',
  'pdiDataset': 'Protein-Drug Interaction Dataset',
  'licenced': 'Licensed data',
  'resultSize': 'Result Size',
  'k': 'K',
  'numTrees': 'Number of trees',
  'tolerance': 'Tolerance',
  'dampingFactor': 'Damping Factor',
  'maxDeg': 'Maximum Degree',
  'hubPenalty': 'Hub Penalty',
  'alpha': 'Adjusted p-value cutoff',
  'kegg': 'Geneset KEGG',
  'reactome': 'Geneset Reactome',
  'wiki': 'Geneset WikiPathway',
  'ignoreIsolated': 'Ignore isolated nodes',
  'seed': 'Seed',
  'includeIndirectDrugs': 'Include indirect drugs',
  'includeNonApprovedDrugs': 'Include non-approved drugs',
  'numRandomSeedSets': 'Number Random Seed Sets',
  'numRandomDrugTargetSets': 'Number Random Drug Target Sets',
  'target' : 'Target'
};

private hidden = ['config', 'seeds', 'inputNetwork', 'input_network', 'customEdges', 'custom_edges'];

public get candidates(): Task[] {
  const finished: Task[] = [];
  for (const task of this.analysis.tasks) { //const is something like final in java, i.e. not reassignable 
    if (task.info.done) {
      finished.push(task); // .push is like .append in python 
    }
  }
  return finished;
}



public close() {
  this.show = false; //hides dialog again
  this.showChange.emit(this.show); // sends state to page
}

public async onSelectA() { //Runs when you pick Task A (through (ngModelChange) in the HTML); async == this method waits for the server to respond before continuing
  const task = this.candidates.find(t => t.token === this.tokenA);
  const result = await this.netex.getTaskResult(this.tokenA); //asks your backend for the full result of Task A
  this.paramsA = result.parameters;
  this.tokenAAlgorithmName = algorithmNames[task.info.algorithm];
}

public async onSelectB() {
  const task = this.candidates.find(t => t.token === this.tokenB);
  const result = await this.netex.getTaskResult(this.tokenB);
  this.paramsB = result.parameters;
  this.tokenBAlgorithmName = algorithmNames[task.info.algorithm];
}


// public visibleParams(params: any) {
//   const result = [];
//   for (const key in params) {                 
//     if (this.hidden.includes(key)) {          
//       continue;
//     }
//     let value = params[key];
//     if (value && typeof value === 'object' && value.name) {
//       value = value.name;                     // dataset dict -> just its name
//     }
//     result.push({key: key, value: value});
//   }
//   return result;
// }

// Turns one value into text: dataset dict -> its name, missing -> "/"
public displayValue(value: any): string {
  if (value === undefined || value === null) {
    return ' ';
  }
  if (typeof value === 'object' && value.name) {
    return value.name;
  }
  return String(value);
}

public paramRows(){
  const rows = [];
  
  let paramsA = this.paramsA; //let is reassignable variable
  if (paramsA === null) {
    paramsA = {};
  }
  let paramsB = this.paramsB;
  if (paramsB === null) {
    paramsB = {};
  }
  let differentTNames = false;
    if (this.targetNames[paramsA.target] !== this.targetNames[paramsB.target]) {
      differentTNames = true;
    }
  let differentANames = false;
    if (this.tokenAAlgorithmName !== this.tokenBAlgorithmName) {
      differentANames = true;
    }
  let seedNum = false;
    if (paramsA.seeds?.length !== paramsB.seeds?.length) {
      seedNum = true;
    }

  rows.push({key: 'Task', a: this.targetNames[paramsA.target], b: this.targetNames[paramsB.target], different: differentTNames});
  rows.push({key: 'Algorithm', a: this.tokenAAlgorithmName, b: this.tokenBAlgorithmName, different: differentANames});
  rows.push({key: 'Number of Seeds', a: paramsA.seeds?.length, b: paramsB.seeds?.length, different: seedNum});

  const allKeys: string[] = [];
  for (const key in paramsA) {
    allKeys.push(key);
    }

  for (const key in paramsB) { //key here is different than block before
    if (!allKeys.includes(key)) {
      allKeys.push(key);
    }
  }

  for (const key of allKeys) {
    if (this.hidden.includes(key)) {
      continue;
    }
    let valueA = this.displayValue(paramsA[key]);
    let valueB = this.displayValue(paramsB[key]);
    
  
  
  let label = key;
  
  if (key in this.paramLabels) {
    label = this.paramLabels[key];
  }

    let different = false;
    
    if (valueA !== valueB && valueA !== ' ' && valueB !==' ') {
      different = true;
    }
    rows.push({key: label, a: valueA, b: valueB, different: different});
  }

  return rows;
}

public async startCompare() {
  if (!this.tokenA || !this.tokenB) { 
    return; 
  }
  const taskA = this.candidates.find(t => t.token === this.tokenA);
  const target = taskA.info.target;
  const parameters: any = {
    token_a: this.tokenA,
    token_b: this.tokenB,
    seeds: [],
    config: this.drugstoneConfig.currentConfig(),
    ppi_dataset: this.drugstoneConfig.config.interactionProteinProtein,
    pdi_dataset: this.drugstoneConfig.config.interactionDrugProtein,
    licenced: this.drugstoneConfig.config.licensedDatasets,
  };


 
  const token = await this.analysis.startAnalysis('compare',target, parameters);


  const object = {taskId: token, algorithm: 'compare', target: target, params: parameters};
  this.taskEvent.emit(object);
  this.close();
}

}

