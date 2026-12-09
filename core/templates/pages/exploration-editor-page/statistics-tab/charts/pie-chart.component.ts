// Copyright 2014 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Directive for pie chart visualization.
 */

import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import {Subscription} from 'rxjs';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {
  InsertScriptService,
  KNOWN_SCRIPTS,
} from 'services/insert-script.service';

export type ChartLegendPosition =
  | 'bottom'
  | 'left'
  | 'in'
  | 'none'
  | 'right'
  | 'top';

@Component({
  selector: 'oppia-pie-chart',
  templateUrl: './pie-chart.component.html',
})
export class PieChartComponent implements OnInit, OnDestroy, AfterViewInit {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @ViewChild('pieChart') pieChart!: ElementRef;

  // A read-only array representing the table of chart data. Each row is either
  // a header row (all values are strings, e.g. ['Type', 'Number']) or a data
  // row (the label in column 0 is a string and the value in column 1 is a
  // number), which is why the row type is a string-or-number union.
  @Input() data!: (string | number)[][];
  // A read-only object containing several chart options. This object
  // should have the following keys: pieHole, pieSliceTextStyleColor,
  // chartAreaWidth, colors, height, legendPosition, width.
  @Input() options!: {
    chartAreaWidth: number;
    colors: string[];
    height: number;
    left: number;
    legendPosition: string;
    pieHole: number;
    pieSliceBorderColor: string;
    pieSliceTextStyleColor: string;
    title: string;
    width: number;
  };

  chart!: google.visualization.PieChart;
  directiveSubscriptions = new Subscription();

  constructor(
    private windowDimensionsService: WindowDimensionsService,
    private insertScriptService: InsertScriptService
  ) {}

  redrawChart(): void {
    // The chart is only created once the Google Charts library has loaded
    // (see ngAfterViewInit), so there is nothing to draw until then. This
    // also guards against resize events arriving before the library loads,
    // which previously threw because `google` was undefined (see #28444).
    // The `typeof` check is needed because referencing `google` directly
    // would itself throw while the library is still loading.
    if (
      this.chart &&
      typeof google !== 'undefined' &&
      google.visualization
    ) {
      this.chart.draw(google.visualization.arrayToDataTable(this.data), {
        title: this.options.title,
        pieHole: this.options.pieHole,
        pieSliceTextStyle: {
          color: this.options.pieSliceTextStyleColor,
        },
        pieSliceBorderColor: this.options.pieSliceBorderColor,
        pieSliceText: 'none',
        chartArea: {
          left: this.options.left,
          width: this.options.chartAreaWidth,
        },
        colors: this.options.colors,
        height: this.options.height,
        legend: {
          position: (this.options.legendPosition ||
            'none') as ChartLegendPosition,
        },
        width: this.options.width,
      });
    }
  }

  ngAfterViewInit(): void {
    // The Google Charts loader used to be included by the old exploration
    // editor page template, which was removed when the page was migrated
    // to Angular (see #20973). Without the loader, `google` is undefined
    // here and the chart never renders (see #28444), so load the library
    // on demand and only create the chart once it is ready.
    this.insertScriptService.loadScript(KNOWN_SCRIPTS.GOOGLE_CHARTS, () => {
      // The loader script has loaded by the time this callback runs, so
      // `google.charts` is defined here. If the chart package is already
      // loaded (for example, the component was re-created), do not load
      // it again.
      if (!google.visualization?.PieChart) {
        google.charts.load('current', {packages: ['corechart']});
      }
      // Need to wait for the library to finish loading before the
      // chart can be created.
      // https://stackoverflow.com/questions/42714876/
      google.charts.setOnLoadCallback(() => {
        if (!this.chart) {
          setTimeout(() => {
            this.chart = new google.visualization.PieChart(
              this.pieChart.nativeElement
            );
            this.redrawChart();
          });
        }
      });
    });
  }

  ngOnInit(): void {
    this.directiveSubscriptions.add(
      this.windowDimensionsService.getResizeEvent().subscribe(() => {
        setTimeout(() => {
          this.redrawChart();
        });
      })
    );
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }
}
